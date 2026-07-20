import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../../app.js';
import { env } from '../../config/env.js';
import { connectToDatabase, disconnectFromDatabase } from '../../database/mongoose.js';
import { AssessmentModel } from '../assessments/assessments.model.js';
import { hashPassword } from '../users/password.js';
import { UserModel } from '../users/users.model.js';
import { ResumeModel } from '../resumes/resumes.model.js';
import { buildMinimalPdf } from '../resumes/test-helpers/build-minimal-pdf.js';
import { InterviewModel } from './interviews.model.js';

const getSetCookies = (response: request.Response): string[] => {
  const raw: unknown = response.headers['set-cookie'];
  return Array.isArray(raw) ? raw : [];
};

describe('interviews + assessments (integration)', () => {
  const app = createApp();
  const suffix = randomUUID();
  const password = 'password123';
  const candidateEmail = `interview-candidate-${suffix}@example.com`;
  const otherCandidateEmail = `interview-other-${suffix}@example.com`;
  const interviewerEmail = `interview-interviewer-${suffix}@example.com`;
  const pdf = buildMinimalPdf('Jane Doe Senior Frontend Engineer React TypeScript Node.js');

  let candidateCookie = '';
  let otherCandidateCookie = '';
  let interviewerCookie = '';
  let resumeId = '';
  let interviewId = '';

  beforeAll(async () => {
    await connectToDatabase();
    await UserModel.create({
      name: 'Test Interviewer',
      email: interviewerEmail,
      passwordHash: await hashPassword(password),
      role: 'interviewer',
    });

    const candidateRegister = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test Candidate', email: candidateEmail, password });
    candidateCookie =
      getSetCookies(candidateRegister).find((c) => c.startsWith('accessToken=')) ?? '';

    const otherRegister = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Other Candidate', email: otherCandidateEmail, password });
    otherCandidateCookie =
      getSetCookies(otherRegister).find((c) => c.startsWith('accessToken=')) ?? '';

    const interviewerLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: interviewerEmail, password });
    interviewerCookie =
      getSetCookies(interviewerLogin).find((c) => c.startsWith('accessToken=')) ?? '';

    const resumeUpload = await request(app)
      .post('/api/v1/resumes')
      .set('Cookie', candidateCookie)
      .attach('resume', pdf, { filename: 'resume.pdf', contentType: 'application/pdf' });
    resumeId = resumeUpload.body.data.id;
  }, 30000);

  afterAll(async () => {
    const users = await UserModel.find({ email: { $regex: suffix } }).lean();
    const userIds = users.map((u) => u._id);

    const resumes = await ResumeModel.find({ userId: { $in: userIds } }).lean();
    await Promise.all(
      resumes.map((r) =>
        unlink(path.join(env.LOCAL_STORAGE_ROOT, r.storagePath)).catch(() => undefined),
      ),
    );
    await ResumeModel.deleteMany({ _id: { $in: resumes.map((r) => r._id) } });

    const interviews = await InterviewModel.find({ userId: { $in: userIds } }).lean();
    await AssessmentModel.deleteMany({ interviewId: { $in: interviews.map((i) => i._id) } });
    await InterviewModel.deleteMany({ _id: { $in: interviews.map((i) => i._id) } });

    await UserModel.deleteMany({ email: { $regex: suffix } });
    await disconnectFromDatabase();
  }, 30000);

  it('forbids an interviewer from creating an interview', async () => {
    const response = await request(app)
      .post('/api/v1/interviews')
      .set('Cookie', interviewerCookie)
      .send({ resumeId, targetRole: 'Frontend Engineer', seniority: 'senior' });

    expect(response.status).toBe(403);
  });

  it("rejects creating an interview from another candidate's resume", async () => {
    const response = await request(app)
      .post('/api/v1/interviews')
      .set('Cookie', otherCandidateCookie)
      .send({ resumeId, targetRole: 'Frontend Engineer', seniority: 'senior' });

    expect(response.status).toBe(404);
  });

  it('rejects an invalid payload', async () => {
    const response = await request(app)
      .post('/api/v1/interviews')
      .set('Cookie', candidateCookie)
      .send({ resumeId, targetRole: '', seniority: 'senior' });

    expect(response.status).toBe(400);
  });

  it('creates an interview with exactly 5 questions', async () => {
    const response = await request(app)
      .post('/api/v1/interviews')
      .set('Cookie', candidateCookie)
      .send({ resumeId, targetRole: 'Frontend Engineer', seniority: 'senior' });

    expect(response.status).toBe(201);
    expect(response.body.data.questions).toHaveLength(5);
    expect(response.body.data.status).toBe('in_progress');
    interviewId = response.body.data.id;
  });

  it('replays the cached response for a repeated Idempotency-Key', async () => {
    const key = randomUUID();
    const body = { resumeId, targetRole: 'Backend Engineer', seniority: 'mid' };
    const first = await request(app)
      .post('/api/v1/interviews')
      .set('Cookie', candidateCookie)
      .set('Idempotency-Key', key)
      .send(body);
    const second = await request(app)
      .post('/api/v1/interviews')
      .set('Cookie', candidateCookie)
      .set('Idempotency-Key', key)
      .send(body);

    expect(first.body.data.id).toBe(second.body.data.id);
  });

  it('returns 404 when another candidate requests this interview', async () => {
    const response = await request(app)
      .get(`/api/v1/interviews/${interviewId}`)
      .set('Cookie', otherCandidateCookie);

    expect(response.status).toBe(404);
  });

  it('returns the interview for its owner', async () => {
    const response = await request(app)
      .get(`/api/v1/interviews/${interviewId}`)
      .set('Cookie', candidateCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(interviewId);
  });

  it('rejects answering with a questionId that does not belong to this interview', async () => {
    const response = await request(app)
      .post(`/api/v1/interviews/${interviewId}/answers`)
      .set('Cookie', candidateCookie)
      .send({ questionId: '64b6f0f0f0f0f0f0f0f0f0f0', text: 'An answer.' });

    expect(response.status).toBe(404);
  });

  it('saves an answer for each question, upserting on repeat', async () => {
    const getResponse = await request(app)
      .get(`/api/v1/interviews/${interviewId}`)
      .set('Cookie', candidateCookie);
    const questions: { id: string }[] = getResponse.body.data.questions;

    for (const question of questions) {
      const response = await request(app)
        .post(`/api/v1/interviews/${interviewId}/answers`)
        .set('Cookie', candidateCookie)
        .send({ questionId: question.id, text: `Answer to ${question.id}` });
      expect(response.status).toBe(200);
    }

    const overwrite = await request(app)
      .post(`/api/v1/interviews/${interviewId}/answers`)
      .set('Cookie', candidateCookie)
      .send({ questionId: questions[0]!.id, text: 'Revised answer.' });

    expect(overwrite.status).toBe(200);
    expect(overwrite.body.data.answers).toHaveLength(questions.length);
    const revised = overwrite.body.data.answers.find(
      (a: { questionId: string }) => a.questionId === questions[0]!.id,
    );
    expect(revised.text).toBe('Revised answer.');
  }, 20000);

  it('forbids completing an interview that belongs to another candidate', async () => {
    const response = await request(app)
      .post(`/api/v1/interviews/${interviewId}/complete`)
      .set('Cookie', otherCandidateCookie);

    expect(response.status).toBe(404);
  });

  it('completes the interview and returns a scored assessment', async () => {
    const response = await request(app)
      .post(`/api/v1/interviews/${interviewId}/complete`)
      .set('Cookie', candidateCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.overallScore).toBeGreaterThanOrEqual(0);
    expect(response.body.data.categoryScores).toHaveProperty('relevance');
  }, 20000);

  it('rejects completing the same interview twice (guards double-submit)', async () => {
    const response = await request(app)
      .post(`/api/v1/interviews/${interviewId}/complete`)
      .set('Cookie', candidateCookie);

    expect(response.status).toBe(409);
  });

  it('rejects saving an answer after completion', async () => {
    const getResponse = await request(app)
      .get(`/api/v1/interviews/${interviewId}`)
      .set('Cookie', candidateCookie);
    const questionId = getResponse.body.data.questions[0].id;

    const response = await request(app)
      .post(`/api/v1/interviews/${interviewId}/answers`)
      .set('Cookie', candidateCookie)
      .send({ questionId, text: 'Too late.' });

    expect(response.status).toBe(409);
  });

  it('retrieves the completed assessment via GET /assessments/:id', async () => {
    const interview = await request(app)
      .get(`/api/v1/interviews/${interviewId}`)
      .set('Cookie', candidateCookie);
    const assessmentId = interview.body.data.assessmentId;
    expect(assessmentId).toBeTruthy();

    const response = await request(app)
      .get(`/api/v1/assessments/${assessmentId}`)
      .set('Cookie', candidateCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.interviewId).toBe(interviewId);
  });

  it("returns 404 for another candidate's assessment", async () => {
    const interview = await request(app)
      .get(`/api/v1/interviews/${interviewId}`)
      .set('Cookie', candidateCookie);
    const assessmentId = interview.body.data.assessmentId;

    const response = await request(app)
      .get(`/api/v1/assessments/${assessmentId}`)
      .set('Cookie', otherCandidateCookie);

    expect(response.status).toBe(404);
  });

  it("lists the candidate's assessment history, paginated", async () => {
    const response = await request(app).get('/api/v1/assessments').set('Cookie', candidateCookie);

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.data.length).toBeGreaterThanOrEqual(1);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 10 });
  });
});
