import type { Types } from 'mongoose';
import {
  InterviewModel,
  type AnswerSubdocument,
  type InterviewStatus,
  type QuestionSubdocument,
} from './interviews.model.js';

export interface InterviewRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  resumeId: Types.ObjectId;
  targetRole: string;
  seniority: string;
  jobDescription?: string;
  questions: QuestionSubdocument[];
  answers: AnswerSubdocument[];
  status: InterviewStatus;
  assessmentId?: Types.ObjectId;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateInterviewData {
  userId: string;
  resumeId: string;
  targetRole: string;
  seniority: string;
  jobDescription?: string;
  questions: { text: string }[];
}

export class InterviewsRepository {
  public async create(data: CreateInterviewData): Promise<InterviewRecord> {
    const created = await InterviewModel.create(data);
    return created.toObject<InterviewRecord>();
  }

  public findByIdForUser(id: string, userId: string): Promise<InterviewRecord | null> {
    return InterviewModel.findOne({ _id: id, userId }).lean<InterviewRecord>().exec();
  }

  public replaceAnswers(
    id: string,
    userId: string,
    answers: AnswerSubdocument[],
  ): Promise<InterviewRecord | null> {
    return InterviewModel.findOneAndUpdate(
      { _id: id, userId },
      { $set: { answers } },
      { new: true, runValidators: true },
    )
      .lean<InterviewRecord>()
      .exec();
  }

  /**
   * Atomically transitions `in_progress` → `completed`, returning the *pre*-update document
   * (so the caller has questions/answers to build an assessment from) or `null` if no document
   * matched — either it doesn't exist, or (the case this guards against) it was already
   * completed by a concurrent request. Only one concurrent caller can ever win this.
   */
  public claimForCompletion(id: string, userId: string): Promise<InterviewRecord | null> {
    return InterviewModel.findOneAndUpdate(
      { _id: id, userId, status: 'in_progress' },
      { $set: { status: 'completed', completedAt: new Date() } },
      { new: false },
    )
      .lean<InterviewRecord>()
      .exec();
  }

  /** Compensating action if assessment creation fails after a successful claim. */
  public async revertToInProgress(id: string, userId: string): Promise<void> {
    await InterviewModel.updateOne(
      { _id: id, userId, status: 'completed' },
      { $set: { status: 'in_progress' }, $unset: { completedAt: 1 } },
    ).exec();
  }

  public setAssessmentId(
    id: string,
    userId: string,
    assessmentId: string,
  ): Promise<InterviewRecord | null> {
    return InterviewModel.findOneAndUpdate(
      { _id: id, userId },
      { $set: { assessmentId } },
      { new: true },
    )
      .lean<InterviewRecord>()
      .exec();
  }
}
