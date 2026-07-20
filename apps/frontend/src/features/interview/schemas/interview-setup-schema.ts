import { z } from 'zod';

/**
 * Fixed seniority options for the setup form's <select>. The backend accepts
 * any non-empty string up to 50 chars (see
 * apps/backend/src/modules/interviews/interviews.validation.ts) — roles vary
 * too widely to fix as a list, but seniority is a small, well-known set, so a
 * dropdown is better UX than free text here.
 */
export const SENIORITY_OPTIONS = ['junior', 'mid', 'senior', 'staff'] as const;
export type SeniorityOption = (typeof SENIORITY_OPTIONS)[number];

// Mirrors the backend's createInterviewSchema body shape
// (apps/backend/src/modules/interviews/interviews.validation.ts) for
// targetRole/jobDescription's length caps, so client-side validation never
// disagrees with the server.
export const interviewSetupSchema = z.object({
  targetRole: z
    .string()
    .trim()
    .min(1, 'Target role is required')
    .max(100, 'Target role is too long'),
  seniority: z.enum(SENIORITY_OPTIONS, {
    errorMap: () => ({ message: 'Choose a seniority level' }),
  }),
  jobDescription: z
    .string()
    .trim()
    .max(5000, 'Job description is too long')
    .optional()
    .or(z.literal('')),
});

export type InterviewSetupFormValues = z.infer<typeof interviewSetupSchema>;
