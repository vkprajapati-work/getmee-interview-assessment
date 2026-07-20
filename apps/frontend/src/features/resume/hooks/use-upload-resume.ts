import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { resumeApi } from '../api/resume-api';
import { resumeKeys } from '../api/query-keys';
import type { PublicResume } from '../types';

interface UploadAttempt {
  file: File;
  idempotencyKey: string;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Fallback for environments without crypto.randomUUID (e.g. the jsdom test
  // environment — all supported evergreen browsers implement it natively).
  // This key only needs to be unique per attempt, not unguessable, so a
  // Math.random()-based v4-shaped string is fine here.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === 'x' ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

/**
 * Uploads a resume. A single Idempotency-Key is generated per upload
 * *attempt* (a chosen File) and reused across retries of that same file —
 * regenerated only when the caller passes a different File object — so a
 * double-click or a retry-after-timeout on the same file can't create a
 * second resume server-side. See docs/PROJECT_CONTEXT.md §8b.
 */
export function useUploadResume() {
  const queryClient = useQueryClient();
  const attemptRef = useRef<UploadAttempt | null>(null);

  function keyFor(file: File): string {
    if (attemptRef.current && attemptRef.current.file === file) {
      return attemptRef.current.idempotencyKey;
    }
    const idempotencyKey = generateIdempotencyKey();
    attemptRef.current = { file, idempotencyKey };
    return idempotencyKey;
  }

  return useMutation({
    mutationFn: (file: File) => resumeApi.upload(file, keyFor(file)),
    onSuccess: (resume: PublicResume) => {
      // The upload response already carries the full, just-created resource
      // — seed the review screen's query cache directly so navigating
      // straight there doesn't pay for a redundant GET. The screen still
      // works standalone via useResume() on a direct load/refresh, once this
      // cache entry goes stale or was never seeded.
      queryClient.setQueryData(resumeKeys.detail(resume.id), resume);
      attemptRef.current = null;
    },
  });
}
