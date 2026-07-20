import type { Types } from 'mongoose';
import type { ResumeProfile } from '../ai/index.js';
import { ResumeModel } from './resumes.model.js';

export interface ResumeRecord {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  originalFilename: string;
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
  profile: ResumeProfile;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateResumeData {
  userId: string;
  originalFilename: string;
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
  profile: ResumeProfile;
}

export class ResumesRepository {
  public async create(data: CreateResumeData): Promise<ResumeRecord> {
    const created = await ResumeModel.create(data);
    return created.toObject<ResumeRecord>();
  }

  /** Scoped by owner at the query level — a non-owner lookup returns null, not another user's data. */
  public findByIdForUser(id: string, userId: string): Promise<ResumeRecord | null> {
    return ResumeModel.findOne({ _id: id, userId }).lean<ResumeRecord>().exec();
  }

  public updateProfileForUser(
    id: string,
    userId: string,
    profile: Partial<ResumeProfile>,
  ): Promise<ResumeRecord | null> {
    return ResumeModel.findOneAndUpdate(
      { _id: id, userId },
      {
        $set: Object.fromEntries(
          Object.entries(profile).map(([key, value]) => [`profile.${key}`, value]),
        ),
      },
      { new: true, runValidators: true },
    )
      .lean<ResumeRecord>()
      .exec();
  }
}
