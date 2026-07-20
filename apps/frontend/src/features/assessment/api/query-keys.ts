export interface AssessmentListParams {
  page: number;
  limit: number;
}

export const assessmentKeys = {
  all: ['assessment'] as const,
  lists: () => [...assessmentKeys.all, 'list'] as const,
  list: (params: AssessmentListParams) => [...assessmentKeys.lists(), params] as const,
  detail: (id: string) => [...assessmentKeys.all, 'detail', id] as const,
};
