export const resumeKeys = {
  all: ['resume'] as const,
  detail: (id: string) => [...resumeKeys.all, 'detail', id] as const,
};
