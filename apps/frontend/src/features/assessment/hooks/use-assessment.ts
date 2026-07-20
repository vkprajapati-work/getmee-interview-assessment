import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/types/api';
import { assessmentApi } from '../api/assessment-api';
import { assessmentKeys } from '../api/query-keys';
import type { PublicAssessment } from '../types';

/**
 * Loads a single assessment by id. `seedAssessment` lets a caller that just
 * received this exact assessment from `POST /interviews/:id/complete` (see
 * features/interview) pass it straight in as `initialData` — no extra GET on
 * the happy path — while the screen still works standalone on a direct
 * load/refresh via a real fetch once no seed is available. See
 * AssessmentResultsPage for how the seed is sourced (router navigation
 * `state`, not a cross-feature cache write — features/interview never
 * imports this feature's query-keys/cache internals).
 */
export function useAssessment(id: string | undefined, seedAssessment?: PublicAssessment) {
  return useQuery<PublicAssessment, ApiError>({
    queryKey: assessmentKeys.detail(id ?? ''),
    queryFn: () => assessmentApi.getById(id as string),
    enabled: Boolean(id),
    initialData: seedAssessment,
    staleTime: 30_000,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        return false;
      }
      return failureCount < 1;
    },
  });
}
