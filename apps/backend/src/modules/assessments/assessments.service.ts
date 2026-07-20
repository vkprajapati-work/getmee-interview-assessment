import {
  assessmentSchema,
  getAiProvider,
  type AiProvider,
  type QuestionAnswerPair,
} from '../ai/index.js';
import { NotFoundError } from '../../shared/errors.js';
import { AssessmentsRepository, type AssessmentRecord } from './assessments.repository.js';
import type { PublicAssessment } from './assessments.types.js';

const toPublicAssessment = (record: AssessmentRecord): PublicAssessment => ({
  id: record._id.toString(),
  userId: record.userId.toString(),
  interviewId: record.interviewId.toString(),
  targetRole: record.targetRole,
  seniority: record.seniority,
  overallScore: record.overallScore,
  categoryScores: record.categoryScores,
  strengths: record.strengths,
  improvementAreas: record.improvementAreas,
  improvedAnswerExample: record.improvedAnswerExample,
  createdAt: record.createdAt,
});

export interface CreateAssessmentInput {
  userId: string;
  interviewId: string;
  targetRole: string;
  seniority: string;
  qaPairs: QuestionAnswerPair[];
}

export interface ListAssessmentsResult {
  items: PublicAssessment[];
  total: number;
}

export class AssessmentsService {
  public constructor(
    private readonly repo = new AssessmentsRepository(),
    private readonly aiProvider: AiProvider = getAiProvider(),
  ) {}

  /** Called by interviews.service on completion — see its atomic claim + rollback in interviews.service.ts. */
  public async createForInterview(input: CreateAssessmentInput): Promise<PublicAssessment> {
    const rawAssessment = await this.aiProvider.generateAssessment({
      targetRole: input.targetRole,
      seniority: input.seniority,
      qaPairs: input.qaPairs,
    });
    const assessment = assessmentSchema.parse(rawAssessment);

    const created = await this.repo.create({
      userId: input.userId,
      interviewId: input.interviewId,
      targetRole: input.targetRole,
      seniority: input.seniority,
      ...assessment,
    });

    return toPublicAssessment(created);
  }

  public async getById(id: string, userId: string): Promise<PublicAssessment> {
    const record = await this.repo.findByIdForUser(id, userId);
    if (!record) {
      throw new NotFoundError('Assessment not found');
    }
    return toPublicAssessment(record);
  }

  public async list(userId: string, page: number, limit: number): Promise<ListAssessmentsResult> {
    const { items, total } = await this.repo.listForUser(userId, page, limit);
    return { items: items.map(toPublicAssessment), total };
  }
}
