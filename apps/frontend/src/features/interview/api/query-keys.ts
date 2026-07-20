export const interviewKeys = {
  all: ['interview'] as const,
  detail: (id: string) => [...interviewKeys.all, 'detail', id] as const,
};
