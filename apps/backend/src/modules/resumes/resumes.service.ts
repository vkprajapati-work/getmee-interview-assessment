import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';
import { getAiProvider, resumeProfileSchema, type ResumeProfile } from '../ai/index.js';
import { NotFoundError } from '../../shared/errors.js';
import { detectAndValidateFileType } from './file-validation.js';
import { saveResumeFile } from './file-storage.js';
import { IdempotencyCache } from '../../utils/idempotency-cache.js';
import { ResumesRepository, type ResumeRecord } from './resumes.repository.js';
import type { PublicResume, UploadedFile } from './resumes.types.js';
import { extractResumeText } from './text-extraction.js';
import type { UpdateResumeProfileInput } from './resumes.validation.js';

const toPublicResume = (record: ResumeRecord): PublicResume => ({
  id: record._id.toString(),
  userId: record.userId.toString(),
  originalFilename: record.originalFilename,
  mimeType: record.mimeType,
  fileSizeBytes: record.fileSizeBytes,
  profile: record.profile,
  createdAt: record.createdAt,
});

export class ResumesService {
  public constructor(
    private readonly repo = new ResumesRepository(),
    private readonly aiProvider = getAiProvider(),
    private readonly idempotencyCache = new IdempotencyCache<PublicResume>(),
  ) {}

  public async createResume(
    userId: string,
    file: UploadedFile,
    idempotencyKey?: string,
  ): Promise<PublicResume> {
    if (idempotencyKey) {
      const cached = this.idempotencyCache.get(userId, idempotencyKey);
      if (cached) {
        return cached;
      }
    }

    const { ext, mime } = await detectAndValidateFileType(file.buffer);
    const resumeText = await extractResumeText(file.buffer, ext);
    const rawProfile = await this.aiProvider.extractResumeProfile({ resumeText });
    const profile: ResumeProfile = resumeProfileSchema.parse(rawProfile);

    // The AI step and the persistence that follows it are one unit (docs/PROJECT_CONTEXT.md
    // §8b) — nothing above this line has written anything, so a failure so far leaves no trace.
    const storagePath = await saveResumeFile(file.buffer, ext);

    let created: ResumeRecord;
    try {
      created = await this.repo.create({
        userId,
        originalFilename: file.originalname,
        storagePath,
        mimeType: mime,
        fileSizeBytes: file.size,
        profile,
      });
    } catch (error) {
      await unlink(path.join(env.LOCAL_STORAGE_ROOT, storagePath)).catch(() => undefined);
      throw error;
    }

    const publicResume = toPublicResume(created);
    if (idempotencyKey) {
      this.idempotencyCache.set(userId, idempotencyKey, publicResume);
    }
    return publicResume;
  }

  public async getById(id: string, userId: string): Promise<PublicResume> {
    const record = await this.repo.findByIdForUser(id, userId);
    if (!record) {
      throw new NotFoundError('Resume not found');
    }
    return toPublicResume(record);
  }

  public async updateProfile(
    id: string,
    userId: string,
    updates: UpdateResumeProfileInput,
  ): Promise<PublicResume> {
    const sanitizedUpdates: Partial<ResumeProfile> = {};
    if (updates.summary !== undefined) {
      sanitizedUpdates.summary = updates.summary;
    }
    if (updates.skills !== undefined) {
      sanitizedUpdates.skills = updates.skills;
    }
    if (updates.experience !== undefined) {
      sanitizedUpdates.experience = updates.experience;
    }

    const updated = await this.repo.updateProfileForUser(id, userId, sanitizedUpdates);
    if (!updated) {
      throw new NotFoundError('Resume not found');
    }
    return toPublicResume(updated);
  }
}
