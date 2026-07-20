import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';

/**
 * Persists a resume's raw bytes to local disk under `LOCAL_STORAGE_ROOT`, named from a
 * generated UUID and the detected (never client-supplied) extension — never the original
 * filename, so nothing about it can traverse outside the upload directory.
 */
export const saveResumeFile = async (buffer: Buffer, detectedExt: string): Promise<string> => {
  await mkdir(env.LOCAL_STORAGE_ROOT, { recursive: true });
  const filename = `${randomUUID()}.${detectedExt}`;
  await writeFile(path.join(env.LOCAL_STORAGE_ROOT, filename), buffer);
  return filename;
};
