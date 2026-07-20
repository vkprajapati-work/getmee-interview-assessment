import { useMutation, useQueryClient } from '@tanstack/react-query';
import { interviewApi } from '../api/interview-api';
import { interviewKeys } from '../api/query-keys';
import type { SaveAnswerInput } from '../types';

/**
 * Raw answer-save mutation for one interview — upserts by (interviewId,
 * questionId), safe to call repeatedly (this is what autosave relies on).
 * `retry: 1` gives autosave a real, automatic second attempt on a transient
 * failure before its inline "Save failed" indicator gives up (see
 * use-answer-autosave.ts and docs/COMPONENT_GUIDELINES.md §14) — a
 * deliberate addition over this app's usual no-retry-on-mutation default,
 * since answer saves are frequent, low-stakes, and idempotent by
 * construction (FR-7).
 */
export function useSaveAnswer(interviewId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: SaveAnswerInput) => interviewApi.saveAnswer(interviewId, input),
    retry: 1,
    onSuccess: (interview) => {
      queryClient.setQueryData(interviewKeys.detail(interviewId), interview);
    },
  });
}
