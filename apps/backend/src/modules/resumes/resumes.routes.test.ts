import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../../app.js';
import { env } from '../../config/env.js';
import { connectToDatabase, disconnectFromDatabase } from '../../database/mongoose.js';
import { hashPassword } from '../users/password.js';
import { UserModel } from '../users/users.model.js';
import { ResumeModel } from './resumes.model.js';
import { buildMinimalPdf } from './test-helpers/build-minimal-pdf.js';

const getSetCookies = (response: request.Response): string[] => {
  const raw: unknown = response.headers['set-cookie'];
  return Array.isArray(raw) ? raw : [];
};

describe('resumes (integration)', () => {
  const app = createApp();
  const suffix = randomUUID();
  const password = 'password123';
  const candidateEmail = `resume-candidate-${suffix}@example.com`;
  const otherCandidateEmail = `resume-other-${suffix}@example.com`;
  const interviewerEmail = `resume-interviewer-${suffix}@example.com`;
  const pdf = buildMinimalPdf('Jane Doe Senior Frontend Engineer React TypeScript');

  let candidateCookie = '';
  let otherCandidateCookie = '';
  let interviewerCookie = '';
  let resumeId = '';

  beforeAll(async () => {
    await connectToDatabase();
    await UserModel.create({
      name: 'Test Interviewer',
      email: interviewerEmail,
      passwordHash: await hashPassword(password),
      role: 'interviewer',
    });

    const candidateLogin = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Test Candidate', email: candidateEmail, password });
    candidateCookie = getSetCookies(candidateLogin).find((c) => c.startsWith('accessToken=')) ?? '';

    const otherLogin = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Other Candidate', email: otherCandidateEmail, password });
    otherCandidateCookie =
      getSetCookies(otherLogin).find((c) => c.startsWith('accessToken=')) ?? '';

    const interviewerLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: interviewerEmail, password });
    interviewerCookie =
      getSetCookies(interviewerLogin).find((c) => c.startsWith('accessToken=')) ?? '';
  }, 30000);

  afterAll(async () => {
    const resumes = await ResumeModel.find({
      userId: { $in: (await UserModel.find({ email: { $regex: suffix } })).map((u) => u._id) },
    }).lean();
    await Promise.all(
      resumes.map((r) =>
        unlink(path.join(env.LOCAL_STORAGE_ROOT, r.storagePath)).catch(() => undefined),
      ),
    );
    await ResumeModel.deleteMany({ _id: { $in: resumes.map((r) => r._id) } });
    await UserModel.deleteMany({ email: { $regex: suffix } });
    await disconnectFromDatabase();
  }, 30000);

  it('rejects an upload without authentication', async () => {
    const response = await request(app)
      .post('/api/v1/resumes')
      .attach('resume', pdf, { filename: 'resume.pdf', contentType: 'application/pdf' });

    expect(response.status).toBe(401);
  });

  it('forbids an interviewer from uploading a resume', async () => {
    const response = await request(app)
      .post('/api/v1/resumes')
      .set('Cookie', interviewerCookie)
      .attach('resume', pdf, { filename: 'resume.pdf', contentType: 'application/pdf' });

    expect(response.status).toBe(403);
  });

  it('rejects a request with no file attached', async () => {
    const response = await request(app).post('/api/v1/resumes').set('Cookie', candidateCookie);

    expect(response.status).toBe(400);
  });

  it('rejects a file that is not really a PDF/DOCX, regardless of declared Content-Type', async () => {
    const response = await request(app)
      .post('/api/v1/resumes')
      .set('Cookie', candidateCookie)
      .attach('resume', Buffer.from('just some text'), {
        filename: 'resume.pdf',
        contentType: 'application/pdf',
      });

    expect(response.status).toBe(400);
  });

  it('rejects a file over the configured size limit', async () => {
    const oversized = Buffer.alloc(env.MAX_UPLOAD_SIZE_BYTES + 1024, 0);
    const response = await request(app)
      .post('/api/v1/resumes')
      .set('Cookie', candidateCookie)
      .attach('resume', oversized, { filename: 'resume.pdf', contentType: 'application/pdf' });

    expect(response.status).toBe(413);
  }, 20000);

  it('uploads a genuine PDF and returns the extracted profile', async () => {
    const response = await request(app)
      .post('/api/v1/resumes')
      .set('Cookie', candidateCookie)
      .attach('resume', pdf, { filename: 'resume.pdf', contentType: 'application/pdf' });

    expect(response.status).toBe(201);
    expect(response.body.data.mimeType).toBe('application/pdf');
    expect(response.body.data.profile.skills.length).toBeGreaterThan(0);
    expect(response.body.data.storagePath).toBeUndefined();
    resumeId = response.body.data.id;
  });

  it('replays the cached response for a repeated Idempotency-Key', async () => {
    const key = randomUUID();
    const first = await request(app)
      .post('/api/v1/resumes')
      .set('Cookie', candidateCookie)
      .set('Idempotency-Key', key)
      .attach('resume', pdf, { filename: 'resume.pdf', contentType: 'application/pdf' });
    const second = await request(app)
      .post('/api/v1/resumes')
      .set('Cookie', candidateCookie)
      .set('Idempotency-Key', key)
      .attach('resume', pdf, { filename: 'resume.pdf', contentType: 'application/pdf' });

    expect(first.body.data.id).toBe(second.body.data.id);
  });

  it("returns 404 when a candidate requests another candidate's resume", async () => {
    const response = await request(app)
      .get(`/api/v1/resumes/${resumeId}`)
      .set('Cookie', otherCandidateCookie);

    expect(response.status).toBe(404);
  });

  it('returns the resume for its owner', async () => {
    const response = await request(app)
      .get(`/api/v1/resumes/${resumeId}`)
      .set('Cookie', candidateCookie);

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(resumeId);
  });

  it('rejects an update with no fields', async () => {
    const response = await request(app)
      .patch(`/api/v1/resumes/${resumeId}`)
      .set('Cookie', candidateCookie)
      .send({});

    expect(response.status).toBe(400);
  });

  it("lets the owner edit the resume's profile", async () => {
    const response = await request(app)
      .patch(`/api/v1/resumes/${resumeId}`)
      .set('Cookie', candidateCookie)
      .send({ summary: 'A candidate-edited summary.' });

    expect(response.status).toBe(200);
    expect(response.body.data.profile.summary).toBe('A candidate-edited summary.');
  });

  it("returns 404 editing another candidate's resume", async () => {
    const response = await request(app)
      .patch(`/api/v1/resumes/${resumeId}`)
      .set('Cookie', otherCandidateCookie)
      .send({ summary: 'Should not apply.' });

    expect(response.status).toBe(404);
  });
});
