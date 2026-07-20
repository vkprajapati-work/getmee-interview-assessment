import type { Types } from 'mongoose';
import type { CategoryScores } from '../ai/index.js';
import { AssessmentModel, type ImprovedAnswerExample } from './assessments.model.js';

export interface AssessmentRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  interviewId: Types.ObjectId;
  targetRole: string;
  seniority: string;
  overallScore: number;
  categoryScores: CategoryScores;
  strengths: string[];
  improvementAreas: string[];
  improvedAnswerExample: ImprovedAnswerExample;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateAssessmentData {
  userId: string;
  interviewId: string;
  targetRole: string;
  seniority: string;
  overallScore: number;
  categoryScores: CategoryScores;
  strengths: string[];
  improvementAreas: string[];
  improvedAnswerExample: ImprovedAnswerExample;
}

export class AssessmentsRepository {
  public async create(data: CreateAssessmentData): Promise<AssessmentRecord> {
    const created = await AssessmentModel.create(data);
    return created.toObject<AssessmentRecord>();
  }

  public findByIdForUser(id: string, userId: string): Promise<AssessmentRecord | null> {
    return AssessmentModel.findOne({ _id: id, userId }).lean<AssessmentRecord>().exec();
  }

  public async listForUser(
    userId: string,
    page: number,
    limit: number,
  ): Promise<{ items: AssessmentRecord[]; total: number }> {
    const filter = { userId };
    const [items, total] = await Promise.all([
      AssessmentModel.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<AssessmentRecord[]>()
        .exec(),
      AssessmentModel.countDocuments(filter).exec(),
    ]);
    return { items, total };
  }
}
