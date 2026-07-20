import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef } from 'react';
import { interviewApi } from '../api/interview-api';
import { interviewKeys } from '../api/query-keys';
import type { CreateInterviewInput, PublicInterview } from '../types';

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
 * Creates an interview. A single Idempotency-Key is generated per submit
 * *attempt* and reused across retries of that same attempt (cleared once the
 * request finally succeeds) — same pattern and rationale as
 * features/resume's useUploadResume, adapted here for a plain form submit
 * instead of a chosen File: there's no natural "same attempt" identity to
 * key off of (no file object), so the key simply persists across every
 * submit until one finally succeeds. See docs/PROJECT_CONTEXT.md §8b.
 */
export function useCreateInterview() {
  const queryClient = useQueryClient();
  const idempotencyKeyRef = useRef<string | null>(null);

  function keyForAttempt(): string {
    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = generateIdempotencyKey();
    }
    return idempotencyKeyRef.current;
  }

  return useMutation({
    mutationFn: (input: CreateInterviewInput) => interviewApi.create(input, keyForAttempt()),
    onSuccess: (interview: PublicInterview) => {
      // Seed the practice screen's cache directly from the create response —
      // navigating straight there doesn't pay for a redundant GET. Still
      // works standalone via useInterview() on a direct load/refresh, once
      // this cache entry goes stale or was never seeded.
      queryClient.setQueryData(interviewKeys.detail(interview.id), interview);
      idempotencyKeyRef.current = null;
    },
  });
}
