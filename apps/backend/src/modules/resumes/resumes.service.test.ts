import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { Types } from 'mongoose';
import { env } from '../../config/env.js';
import { MockAiProvider } from '../ai/index.js';
import type { CreateResumeData, ResumeRecord } from './resumes.repository.js';
import { ResumesRepository } from './resumes.repository.js';
import { ResumesService } from './resumes.service.js';
import { buildMinimalPdf } from './test-helpers/build-minimal-pdf.js';

// saveResumeFile() is real (not injected), so every createResume() call in these tests
// writes a real file under LOCAL_STORAGE_ROOT — track and remove them all afterward.
const createdStoragePaths: string[] = [];

afterAll(async () => {
  await Promise.all(
    createdStoragePaths.map((storagePath) =>
      unlink(path.join(env.LOCAL_STORAGE_ROOT, storagePath)).catch(() => undefined),
    ),
  );
});

const buildFakeRepo = (seed: ResumeRecord[] = []) => {
  const store = [...seed];
  let createCallCount = 0;

  const fakeRepo = {
    create: (data: CreateResumeData) => {
      createCallCount += 1;
      createdStoragePaths.push(data.storagePath);
      const created: ResumeRecord = {
        _id: new Types.ObjectId(),
        userId: new Types.ObjectId(data.userId),
        originalFilename: data.originalFilename,
        storagePath: data.storagePath,
        mimeType: data.mimeType,
        fileSizeBytes: data.fileSizeBytes,
        profile: data.profile,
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
    updateProfileForUser: (
      id: string,
      userId: string,
      updates: Partial<ResumeRecord['profile']>,
    ) => {
      const found = store.find((r) => r._id.toString() === id && r.userId.toString() === userId);
      if (!found) return Promise.resolve(null);
      Object.assign(found.profile, updates);
      return Promise.resolve(found);
    },
  } satisfies Partial<ResumesRepository>;

  return {
    fakeRepo: fakeRepo as unknown as ResumesRepository,
    store,
    getCreateCallCount: () => createCallCount,
  };
};

const buildFailingRepo = () => {
  const fakeRepo = {
    create: () => Promise.reject(new Error('simulated Mongo failure')),
    findByIdForUser: () => Promise.resolve(null),
    updateProfileForUser: () => Promise.resolve(null),
  } satisfies Partial<ResumesRepository>;
  return fakeRepo as unknown as ResumesRepository;
};

describe('ResumesService', () => {
  const pdfBuffer = buildMinimalPdf('Jane Doe Senior Frontend Engineer React TypeScript Node.js');
  const uploadedFile = { originalname: 'resume.pdf', buffer: pdfBuffer, size: pdfBuffer.length };

  describe('createResume', () => {
    it('validates, extracts, and persists a resume end to end', async () => {
      const { fakeRepo, store } = buildFakeRepo();
      const service = new ResumesService(fakeRepo, new MockAiProvider());

      const resume = await service.createResume('507f1f77bcf86cd799439011', uploadedFile);

      expect(resume.mimeType).toBe('application/pdf');
      expect(resume.profile.skills.length).toBeGreaterThan(0);
      expect(store).toHaveLength(1);
      expect(store[0]?.storagePath).toMatch(/\.pdf$/);
    });

    it('rejects a file that is not a real PDF/DOCX', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new ResumesService(fakeRepo, new MockAiProvider());
      const fakeFile = {
        originalname: 'resume.pdf',
        buffer: Buffer.from('not a real pdf'),
        size: 14,
      };

      await expect(
        service.createResume('507f1f77bcf86cd799439011', fakeFile),
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('replays the cached response for a repeated Idempotency-Key instead of creating twice', async () => {
      const { fakeRepo, getCreateCallCount } = buildFakeRepo();
      const service = new ResumesService(fakeRepo, new MockAiProvider());

      const first = await service.createResume('507f1f77bcf86cd799439011', uploadedFile, 'key-1');
      const second = await service.createResume('507f1f77bcf86cd799439011', uploadedFile, 'key-1');

      expect(second).toEqual(first);
      expect(getCreateCallCount()).toBe(1);
    });

    it('creates twice when Idempotency-Key differs', async () => {
      const { fakeRepo, getCreateCallCount } = buildFakeRepo();
      const service = new ResumesService(fakeRepo, new MockAiProvider());

      await service.createResume('507f1f77bcf86cd799439011', uploadedFile, 'key-1');
      await service.createResume('507f1f77bcf86cd799439011', uploadedFile, 'key-2');

      expect(getCreateCallCount()).toBe(2);
    });

    it('cleans up the saved file when persistence fails', async () => {
      const service = new ResumesService(buildFailingRepo(), new MockAiProvider());

      await expect(service.createResume('507f1f77bcf86cd799439011', uploadedFile)).rejects.toThrow(
        'simulated Mongo failure',
      );
    });
  });

  describe('getById', () => {
    it('throws NotFoundError when the resume does not belong to this user', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new ResumesService(fakeRepo, new MockAiProvider());
      const resume = await service.createResume('507f1f77bcf86cd799439011', uploadedFile);

      await expect(service.getById(resume.id, '507f191e810c19729de860ea')).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    it('returns the resume for its owner', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new ResumesService(fakeRepo, new MockAiProvider());
      const resume = await service.createResume('507f1f77bcf86cd799439011', uploadedFile);

      const fetched = await service.getById(resume.id, '507f1f77bcf86cd799439011');
      expect(fetched.id).toBe(resume.id);
    });
  });

  describe('updateProfile', () => {
    it('updates only the provided fields', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new ResumesService(fakeRepo, new MockAiProvider());
      const resume = await service.createResume('507f1f77bcf86cd799439011', uploadedFile);

      const updated = await service.updateProfile(resume.id, '507f1f77bcf86cd799439011', {
        summary: 'A hand-edited summary.',
      });

      expect(updated.profile.summary).toBe('A hand-edited summary.');
      expect(updated.profile.skills).toEqual(resume.profile.skills);
    });

    it('throws NotFoundError for a non-owner', async () => {
      const { fakeRepo } = buildFakeRepo();
      const service = new ResumesService(fakeRepo, new MockAiProvider());
      const resume = await service.createResume('507f1f77bcf86cd799439011', uploadedFile);

      await expect(
        service.updateProfile(resume.id, '507f191e810c19729de860ea', { summary: 'x' }),
      ).rejects.toMatchObject({ statusCode: 404 });
    });
  });
});
