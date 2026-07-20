import { z } from 'zod';
import { objectIdSchema } from '../../shared/validation.js';

export const createInterviewSchema = {
  body: z.object({
    resumeId: objectIdSchema,
    targetRole: z.string().trim().min(1).max(100),
    seniority: z.string().trim().min(1).max(50),
    jobDescription: z.string().trim().max(5000).optional(),
  }),
};

export const interviewIdParamsSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
};

export const saveAnswerSchema = {
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    questionId: objectIdSchema,
    text: z.string().trim().min(1).max(5000),
  }),
};

export type CreateInterviewInput = z.infer<(typeof createInterviewSchema)['body']>;
export type InterviewIdRouteParams = z.infer<(typeof interviewIdParamsSchema)['params']>;
export type SaveAnswerInput = z.infer<(typeof saveAnswerSchema)['body']>;
