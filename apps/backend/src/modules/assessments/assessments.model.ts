import { Schema, model, type Types } from 'mongoose';
import type { CategoryScores } from '../ai/index.js';

export interface ImprovedAnswerExample {
  question: string;
  original: string;
  improved: string;
}

export interface AssessmentDocument {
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

const categoryScoresSchema = new Schema<CategoryScores>(
  {
    relevance: { type: Number, required: true },
    clarity: { type: Number, required: true },
    structure: { type: Number, required: true },
    communication: { type: Number, required: true },
  },
  { _id: false },
);

const improvedAnswerExampleSchema = new Schema<ImprovedAnswerExample>(
  {
    question: { type: String, required: true },
    original: { type: String, required: true },
    improved: { type: String, required: true },
  },
  { _id: false },
);

const assessmentSchema = new Schema<AssessmentDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    interviewId: { type: Schema.Types.ObjectId, ref: 'Interview', required: true },
    targetRole: { type: String, required: true },
    seniority: { type: String, required: true },
    overallScore: { type: Number, required: true },
    categoryScores: { type: categoryScoresSchema, required: true },
    strengths: { type: [String], required: true },
    improvementAreas: { type: [String], required: true },
    improvedAnswerExample: { type: improvedAnswerExampleSchema, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);

assessmentSchema.index({ userId: 1, createdAt: -1 });
assessmentSchema.index({ interviewId: 1 }, { unique: true });

export const AssessmentModel = model<AssessmentDocument>('Assessment', assessmentSchema);
