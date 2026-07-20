import { Types } from 'mongoose';
import { MockAiProvider } from '../ai/index.js';
import {
  AssessmentsService,
  type CreateAssessmentInput,
  type PublicAssessment,
} from '../assessments/index.js';
import { NotFoundError } from '../../errors/app-error.js';
import { ResumesService, type PublicResume } from '../resumes/index.js';
import type { AnswerSubdocument } from './interviews.model.js';
import type { CreateInterviewData, InterviewRecord } from './interviews.repository.js';
import { InterviewsRepository } from './interviews.repository.js';
import { InterviewsService } from './interviews.service.js';

const RESUME_ID = '507f1f77bcf86cd799439099';
const USER_ID = '507f1f77bcf86cd799439011';
const OTHER_USER_ID = '507f191e810c19729de860ea';

const buildFakeRepo = (seed: InterviewRecord[] = []) => {
  const store = [...seed];

  const fakeRepo = {
    create: (data: CreateInterviewData) => {
      const created: InterviewRecord = {
        _id: new Types.ObjectId(),
        userId: new Types.ObjectId(data.userId),
        resumeId: new Types.ObjectId(data.resumeId),
        targetRole: data.targetRole,
        seniority: data.seniority,
        ...(data.jobDescription !== undefined ? { jobDescription: data.jobDescription } : {}),
        questions: data.questions.map((q) => ({ _id: new Types.ObjectId(), text: q.text })),
        answers: [],
        status: 'in_progress',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      store.push(created);
      return Promise.resolve(created);
    },
    findByIdForUser: (id: string, userId: string) => {
      const found = store.find((r) => r._id.toString() === id && r.userId.toString() === userId);
      return Promise.resolve(found ?? null);
    },
    replaceAnswers: (id: string, userId: string, answers: AnswerSubdocument[]) => {
      const found = store.find((r) => r._id.toString() === id && r.userId.toString() === userId);
      if (!found) return Promise.resolve(null);
      found.answers = answers;
      return Promise.resolve(found);
    },
    claimForCompletion: (id: string, userId: string) => {
      const found = store.find(
        (r) =>
          r._id.toString() === id && r.userId.toString() === userId && r.status === 'in_progress',
      );
      if (!found) return Promise.resolve(null);
      const preUpdate = { ...found, questions: found.questions, answers: found.answers };
      found.status = 'completed';
      found.completedAt = new Date();
      return Promise.resolve(preUpdate);
    },
    revertToInProgress: (id: string, userId: string) => {
      const found = store.find((r) => r._id.toString() === id && r.userId.toString() === userId);
      if (found) {
        found.status = 'in_progress';
        delete found.completedAt;
      }
      return Promise.resolve();
    },
    setAssessmentId: (id: string, userId: string, assessmentId: string) => {
      const found = store.find((r) => r._id.toString() === id && r.userId.toString() === userId);
      if (!found) return Promise.resolve(null);
      found.assessmentId = new Types.ObjectId(assessmentId);
      return Promise.resolve(found);
    },
  } satisfies Partial<InterviewsRepository>;

  return { fakeRepo: fakeRepo as unknown as InterviewsRepository, store };
};

const buildFakeResumesService = (resume: PublicResume | null) => {
  const fake = {
    getById: (id: string, userId: string) => {
      if (resume && resume.id === id && resume.userId === userId) {
        return Promise.resolve(resume);
      }
      return Promise.reject(new NotFoundError('Resume not found'));
    },
  } satisfies Partial<ResumesService>;
  return fake as unknown as ResumesService;
};

const FAKE_RESUME: PublicResume = {
  id: RESUME_ID,
  userId: USER_ID,
  originalFilename: 'resume.pdf',
  mimeType: 'application/pdf',
  fileSizeBytes: 1024,
  profile: { summary: 'Experienced engineer.', skills: ['react'], experience: ['Built things.'] },
  createdAt: new Date(),
};

const buildFakeAssessmentsService = (behavior: 'succeed' | 'fail') => {
  const fake = {
    createForInterview: (input: CreateAssessmentInput) => {
      if (behavior === 'fail') {
        return Promise.reject(new Error('AI provider is down'));
      }
      const assessment: PublicAssessment = {
        id: new Types.ObjectId().toString(),
        userId: input.userId,
        interviewId: input.interviewId,
        targetRole: input.targetRole,
        seniority: input.seniority,
        overallScore: 75,
        categoryScores: { relevance: 75, clarity: 70, structure: 65, communication: 80 },
        strengths: ['Clear communication'],
        improvementAreas: ['Add more specific examples'],
        improvedAnswerExample: { question: 'q', original: 'o', improved: 'i' },
        createdAt: new Date(),
      };
      return Promise.resolve(assessment);
    },
  } satisfies Partial<AssessmentsService>;
  return fake as unknown as AssessmentsService;
};

describe('InterviewsService', () => {
  describe('createInterview', () => {
    it('generates 5 questions from the resume profile and persists the interview', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new InterviewsService(
        fakeRepo,
        buildFakeResumesService(FAKE_RESUME),
        buildFakeAssessmentsService('succeed'),
        new MockAiProvider(),
      );

      const interview = await service.createInterview(USER_ID, {
        resumeId: RESUME_ID,
        targetRole: 'Frontend Engineer',
        seniority: 'senior',
      });

      expect(interview.questions).toHaveLength(5);
      expect(interview.status).toBe('in_progress');
      expect(interview.answers).toHaveLength(0);
    });

    it("propagates NotFoundError for a resume that isn't the caller's own", async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new InterviewsService(
        fakeRepo,
        buildFakeResumesService(FAKE_RESUME),
        buildFakeAssessmentsService('succeed'),
        new MockAiProvider(),
      );

      await expect(
        service.createInterview(OTHER_USER_ID, {
          resumeId: RESUME_ID,
          targetRole: 'Frontend Engineer',
          seniority: 'senior',
        }),
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('replays the cached response for a repeated Idempotency-Key', async () => {
      const { fakeRepo, store } = buildFakeRepo();
      const service = new InterviewsService(
        fakeRepo,
        buildFakeResumesService(FAKE_RESUME),
        buildFakeAssessmentsService('succeed'),
        new MockAiProvider(),
      );

      const first = await service.createInterview(
        USER_ID,
        { resumeId: RESUME_ID, targetRole: 'Frontend Engineer', seniority: 'senior' },
        'key-1',
      );
      const second = await service.createInterview(
        USER_ID,
        { resumeId: RESUME_ID, targetRole: 'Frontend Engineer', seniority: 'senior' },
        'key-1',
      );

      expect(second).toEqual(first);
      expect(store).toHaveLength(1);
    });
  });

  describe('saveAnswer', () => {
    const setup = async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new InterviewsService(
        fakeRepo,
        buildFakeResumesService(FAKE_RESUME),
        buildFakeAssessmentsService('succeed'),
        new MockAiProvider(),
      );
      const interview = await service.createInterview(USER_ID, {
        resumeId: RESUME_ID,
        targetRole: 'Frontend Engineer',
        seniority: 'senior',
      });
      return { service, interview };
    };

    it('adds a new answer and then overwrites it on a second save', async () => {
      const { service, interview } = await setup();
      const questionId = interview.questions[0]!.id;

      const afterFirst = await service.saveAnswer(
        interview.id,
        USER_ID,
        questionId,
        'First draft.',
      );
      expect(afterFirst.answers).toHaveLength(1);
      expect(afterFirst.answers[0]?.text).toBe('First draft.');

      const afterSecond = await service.saveAnswer(
        interview.id,
        USER_ID,
        questionId,
        'Revised answer.',
      );
      expect(afterSecond.answers).toHaveLength(1);
      expect(afterSecond.answers[0]?.text).toBe('Revised answer.');
    });

    it("rejects a questionId that doesn't belong to this interview", async () => {
      const { service, interview } = await setup();

      await expect(
        service.saveAnswer(interview.id, USER_ID, new Types.ObjectId().toString(), 'x'),
      ).rejects.toMatchObject({ statusCode: 404 });
    });

    it('rejects saving an answer once the interview is completed', async () => {
      const { service, interview } = await setup();
      await service.complete(interview.id, USER_ID);

      await expect(
        service.saveAnswer(interview.id, USER_ID, interview.questions[0]!.id, 'too late'),
      ).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  describe('complete', () => {
    it('generates and links an assessment, exactly once', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new InterviewsService(
        fakeRepo,
        buildFakeResumesService(FAKE_RESUME),
        buildFakeAssessmentsService('succeed'),
        new MockAiProvider(),
      );
      const interview = await service.createInterview(USER_ID, {
        resumeId: RESUME_ID,
        targetRole: 'Frontend Engineer',
        seniority: 'senior',
      });

      const assessment = await service.complete(interview.id, USER_ID);

      expect(assessment.interviewId).toBe(interview.id);
      const updated = await service.getById(interview.id, USER_ID);
      expect(updated.status).toBe('completed');
      expect(updated.assessmentId).toBe(assessment.id);
    });

    it('rejects completing an already-completed interview (409, guards double-submit)', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new InterviewsService(
        fakeRepo,
        buildFakeResumesService(FAKE_RESUME),
        buildFakeAssessmentsService('succeed'),
        new MockAiProvider(),
      );
      const interview = await service.createInterview(USER_ID, {
        resumeId: RESUME_ID,
        targetRole: 'Frontend Engineer',
        seniority: 'senior',
      });
      await service.complete(interview.id, USER_ID);

      await expect(service.complete(interview.id, USER_ID)).rejects.toMatchObject({
        statusCode: 409,
      });
    });

    it('rolls back to in_progress when assessment generation fails', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new InterviewsService(
        fakeRepo,
        buildFakeResumesService(FAKE_RESUME),
        buildFakeAssessmentsService('fail'),
        new MockAiProvider(),
      );
      const interview = await service.createInterview(USER_ID, {
        resumeId: RESUME_ID,
        targetRole: 'Frontend Engineer',
        seniority: 'senior',
      });

      await expect(service.complete(interview.id, USER_ID)).rejects.toThrow('AI provider is down');

      const afterFailure = await service.getById(interview.id, USER_ID);
      expect(afterFailure.status).toBe('in_progress');
    });

    it('throws NotFoundError for a nonexistent interview', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new InterviewsService(
        fakeRepo,
        buildFakeResumesService(FAKE_RESUME),
        buildFakeAssessmentsService('succeed'),
        new MockAiProvider(),
      );

      await expect(
        service.complete(new Types.ObjectId().toString(), USER_ID),
      ).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });
});
