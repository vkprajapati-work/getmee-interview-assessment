import { Types } from 'mongoose';
import { MockAiProvider } from '../ai/index.js';
import type { AssessmentRecord, CreateAssessmentData } from './assessments.repository.js';
import { AssessmentsRepository } from './assessments.repository.js';
import { AssessmentsService } from './assessments.service.js';

const buildFakeRepo = (seed: AssessmentRecord[] = []) => {
  const store = [...seed];

  const fakeRepo = {
    create: (data: CreateAssessmentData) => {
      const created: AssessmentRecord = {
        _id: new Types.ObjectId(),
        userId: new Types.ObjectId(data.userId),
        interviewId: new Types.ObjectId(data.interviewId),
        targetRole: data.targetRole,
        seniority: data.seniority,
        overallScore: data.overallScore,
        categoryScores: data.categoryScores,
        strengths: data.strengths,
        improvementAreas: data.improvementAreas,
        improvedAnswerExample: data.improvedAnswerExample,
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
    listForUser: (userId: string, page: number, limit: number) => {
      const filtered = store.filter((r) => r.userId.toString() === userId);
      const items = filtered.slice((page - 1) * limit, page * limit);
      return Promise.resolve({ items, total: filtered.length });
    },
  } satisfies Partial<AssessmentsRepository>;

  return { fakeRepo: fakeRepo as unknown as AssessmentsRepository, store };
};

describe('AssessmentsService', () => {
  const userId = '507f1f77bcf86cd799439011';
  const interviewId = '507f1f77bcf86cd799439012';

  describe('createForInterview', () => {
    it('generates and persists an assessment from question/answer pairs', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new AssessmentsService(fakeRepo, new MockAiProvider());

      const assessment = await service.createForInterview({
        userId,
        interviewId,
        targetRole: 'Frontend Engineer',
        seniority: 'senior',
        qaPairs: [
          {
            question: 'Tell me about a project.',
            answer: 'I built a dashboard used by 500 users.',
          },
        ],
      });

      expect(assessment.userId).toBe(userId);
      expect(assessment.interviewId).toBe(interviewId);
      expect(assessment.overallScore).toBeGreaterThanOrEqual(0);
      expect(assessment.categoryScores).toHaveProperty('relevance');
    });
  });

  describe('getById', () => {
    it('throws NotFoundError for another user', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new AssessmentsService(fakeRepo, new MockAiProvider());
      const assessment = await service.createForInterview({
        userId,
        interviewId,
        targetRole: 'Frontend Engineer',
        seniority: 'senior',
        qaPairs: [],
      });

      await expect(
        service.getById(assessment.id, '507f191e810c19729de860ea'),
      ).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    it('returns the assessment for its owner', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new AssessmentsService(fakeRepo, new MockAiProvider());
      const assessment = await service.createForInterview({
        userId,
        interviewId,
        targetRole: 'Frontend Engineer',
        seniority: 'senior',
        qaPairs: [],
      });

      const fetched = await service.getById(assessment.id, userId);
      expect(fetched.id).toBe(assessment.id);
    });
  });

  describe('list', () => {
    it('paginates and scopes to the requesting user', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new AssessmentsService(fakeRepo, new MockAiProvider());
      await service.createForInterview({
        userId,
        interviewId,
        targetRole: 'Frontend Engineer',
        seniority: 'senior',
        qaPairs: [],
      });
      await service.createForInterview({
        userId: '507f191e810c19729de860ea',
        interviewId: '507f191e810c19729de860eb',
        targetRole: 'Backend Engineer',
        seniority: 'mid',
        qaPairs: [],
      });

      const result = await service.list(userId, 1, 10);

      expect(result.total).toBe(1);
      expect(result.items[0]?.userId).toBe(userId);
    });
  });
});
