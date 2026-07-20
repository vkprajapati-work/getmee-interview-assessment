import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/types/api';
import { resumeApi } from '../api/resume-api';
import { resumeKeys } from '../api/query-keys';
import type { PublicResume } from '../types';

/**
 * Loads a single resume by id — used both for the instant post-upload
 * navigation (served from the cache seeded by useUploadResume, no extra
 * round trip) and for a direct load/refresh of the review screen.
 */
export function useResume(id: string | undefined) {
  return useQuery<PublicResume, ApiError>({
    queryKey: resumeKeys.detail(id ?? ''),
    queryFn: () => resumeApi.getById(id as string),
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
