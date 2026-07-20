import { Schema, model, type Types } from 'mongoose';
import type { ResumeProfile } from '../ai/index.js';

export interface ResumeDocument {
  userId: Types.ObjectId;
  originalFilename: string;
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
  profile: ResumeProfile;
  createdAt: Date;
  updatedAt: Date;
}

const resumeProfileSchema = new Schema<ResumeProfile>(
  {
    summary: { type: String, required: true },
    skills: { type: [String], required: true },
    experience: { type: [String], required: true },
  },
  { _id: false },
);

const resumeSchema = new Schema<ResumeDocument>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    originalFilename: { type: String, required: true, trim: true },
    storagePath: { type: String, required: true },
    mimeType: { type: String, required: true },
    fileSizeBytes: { type: Number, required: true },
    profile: { type: resumeProfileSchema, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.storagePath;
        return ret;
      },
    },
  },
);

resumeSchema.index({ userId: 1 });

export const ResumeModel = model<ResumeDocument>('Resume', resumeSchema);
