import type { ResumeProfile } from '../ai/index.js';

export interface PublicResume {
  id: string;
  userId: string;
  originalFilename: string;
  mimeType: string;
  fileSizeBytes: number;
  profile: ResumeProfile;
  createdAt: Date;
}

export interface UploadedFile {
  originalname: string;
  buffer: Buffer;
  size: number;
}
