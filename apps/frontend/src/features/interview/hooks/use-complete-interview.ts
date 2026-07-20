import { useMutation, useQueryClient } from '@tanstack/react-query';
import { interviewApi } from '../api/interview-api';
import { interviewKeys } from '../api/query-keys';
import type { PublicInterview } from '../types';

/**
 * Completes an interview, returning its newly created assessment directly
 * (no extra round trip to render results — docs/API_GUIDELINES.md). The
 * caller (InterviewPracticePage) is responsible for disabling its triggering
 * control for the mutation's duration — the same double-submit defense used
 * by every other creation flow in this app (docs/PROJECT_CONTEXT.md §8b) —
 * since the backend's own claim-based guard only protects against two
 * concurrent requests, not a client retrying its own already-successful one.
 */
export function useCompleteInterview(interviewId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => interviewApi.complete(interviewId),
    onSuccess: (assessment) => {
      // The interview flips in_progress -> completed server-side the moment
      // this succeeds (docs/PROJECT_CONTEXT.md §8b) — reflect that
      // immediately so a cached interview doesn't render as still editable
      // if the candidate ever navigates back to this URL.
      queryClient.setQueryData<PublicInterview | undefined>(
        interviewKeys.detail(interviewId),
        (previous) =>
          previous ? { ...previous, status: 'completed', assessmentId: assessment.id } : previous,
      );
      // The just-created assessment isn't in any cached history page yet —
      // invalidate assessments' list range so the history screen reflects it
      // whenever it's next viewed. Deliberately *not* importing
      // features/assessment's assessmentKeys value here (even though its
      // barrel could export it): a runtime import would pull that whole
      // feature's component tree into this one's module graph, coupling the
      // two far more tightly than the data actually requires (this literal
      // mirrors assessmentKeys.lists()'s shape by convention — see
      // features/assessment/api/query-keys.ts). Only the `PublicAssessment`
      // *type* crosses this boundary (interview-api.ts) — type-only imports
      // are erased at compile time, so they carry no such coupling.
      void queryClient.invalidateQueries({ queryKey: ['assessment', 'list'] });
    },
  });
}
