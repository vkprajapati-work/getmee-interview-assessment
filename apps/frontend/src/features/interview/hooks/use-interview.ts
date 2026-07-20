import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/types/api';
import { interviewApi } from '../api/interview-api';
import { interviewKeys } from '../api/query-keys';
import type { PublicInterview } from '../types';

/**
 * Loads a single interview by id. Always fetches (or serves an
 * already-warm cache seeded by useCreateInterview) rather than assuming a
 * fresh session — this is what makes resuming after a refresh work: the
 * practice page renders questions + previously-saved answers straight from
 * server state (docs/COMPONENT_GUIDELINES.md §15).
 */
export function useInterview(id: string | undefined) {
  return useQuery<PublicInterview, ApiError>({
    queryKey: interviewKeys.detail(id ?? ''),
    queryFn: () => interviewApi.getById(id as string),
    enabled: Boolean(id),
    staleTime: 30_000,
    retry: (failureCount, error) => {
      // A 4xx (not found / not yours / forbidden / bad request) won't
      // succeed on retry — only retry on a network/server error.
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        return false;
      }
      return failureCount < 1;
    },
  });
}
