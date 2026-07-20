import { Schema, model, Types } from 'mongoose';

export const INTERVIEW_STATUSES = ['in_progress', 'completed'] as const;
export type InterviewStatus = (typeof INTERVIEW_STATUSES)[number];

export interface QuestionSubdocument {
  _id: Types.ObjectId;
  text: string;
}

export interface AnswerSubdocument {
  questionId: Types.ObjectId;
  text: string;
  answeredAt: Date;
}

export interface InterviewDocument {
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

const questionSchema = new Schema<QuestionSubdocument>({ text: { type: String, required: true } });

const answerSchema = new Schema<AnswerSubdocument>(
  {
    questionId: { type: Schema.Types.ObjectId, required: true },
    text: { type: String, required: true },
    answeredAt: { type: Date, required: true },
  },
  { _id: false },
);

const interviewSchema = new Schema<InterviewDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    resumeId: { type: Schema.Types.ObjectId, ref: 'Resume', required: true },
    targetRole: { type: String, required: true },
    seniority: { type: String, required: true },
    jobDescription: { type: String },
    questions: { type: [questionSchema], required: true },
    answers: { type: [answerSchema], default: [] },
    status: { type: String, enum: INTERVIEW_STATUSES, default: 'in_progress', required: true },
    assessmentId: { type: Schema.Types.ObjectId, ref: 'Assessment' },
    completedAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        const questions = ret.questions;
        if (Array.isArray(questions)) {
          ret.questions = questions.map((q: Record<string, unknown>) => ({
            id: String(q._id),
            text: q.text,
          }));
        }
        return ret;
      },
    },
  },
);

interviewSchema.index({ userId: 1 });

export const InterviewModel = model<InterviewDocument>('Interview', interviewSchema);
