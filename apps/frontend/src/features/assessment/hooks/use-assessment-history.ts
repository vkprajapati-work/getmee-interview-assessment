import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { assessmentApi } from '../api/assessment-api';
import { assessmentKeys } from '../api/query-keys';

/**
 * Paginated history of the current candidate's completed assessments.
 * `keepPreviousData` keeps the current page's rows on screen (instead of a
 * loading flash) while the next page loads, per docs/CODING_STANDARDS.md
 * §10.
 */
export function useAssessmentHistory(page: number, limit: number) {
  return useQuery({
    queryKey: assessmentKeys.list({ page, limit }),
    queryFn: () => assessmentApi.list({ page, limit }),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
