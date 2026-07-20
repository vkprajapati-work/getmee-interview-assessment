import { z } from 'zod';
import { objectIdSchema } from '../../shared/validation.js';

export const assessmentIdParamsSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const listAssessmentsQuerySchema = {
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  }),
};

export type AssessmentIdRouteParams = z.infer<(typeof assessmentIdParamsSchema)['params']>;
export type ListAssessmentsQuery = z.infer<(typeof listAssessmentsQuerySchema)['query']>;
