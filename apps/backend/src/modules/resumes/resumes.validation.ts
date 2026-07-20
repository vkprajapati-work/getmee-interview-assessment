import { z } from 'zod';
import { objectIdSchema } from '../../shared/validation.js';

export const resumeIdParamsSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const updateResumeProfileSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object({
      summary: z.string().trim().min(1).max(2000).optional(),
      skills: z.array(z.string().trim().min(1).max(100)).min(1).max(50).optional(),
      experience: z.array(z.string().trim().min(1).max(500)).min(1).max(50).optional(),
    })
    .refine(
      (value) =>
        value.summary !== undefined || value.skills !== undefined || value.experience !== undefined,
      { message: 'At least one of summary, skills, or experience must be provided' },
    ),
};

export type ResumeIdRouteParams = z.infer<(typeof resumeIdParamsSchema)['params']>;
export type UpdateResumeProfileParams = z.infer<(typeof updateResumeProfileSchema)['params']>;
export type UpdateResumeProfileInput = z.infer<(typeof updateResumeProfileSchema)['body']>;
