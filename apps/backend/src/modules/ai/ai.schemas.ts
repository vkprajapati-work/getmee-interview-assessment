import { z } from 'zod';

export const resumeProfileSchema = z.object({
  summary: z.string().trim().min(1),
  skills: z.array(z.string().trim().min(1)).min(1),
  experience: z.array(z.string().trim().min(1)).min(1),
});
export type ResumeProfile = z.infer<typeof resumeProfileSchema>;

export const generatedQuestionsSchema = z.array(z.string().trim().min(1)).length(5);
export type GeneratedQuestions = z.infer<typeof generatedQuestionsSchema>;

export const categoryScoresSchema = z.object({
  relevance: z.number().min(0).max(100),
  clarity: z.number().min(0).max(100),
  structure: z.number().min(0).max(100),
  communication: z.number().min(0).max(100),
});
export type CategoryScores = z.infer<typeof categoryScoresSchema>;

export const assessmentSchema = z.object({
  overallScore: z.number().min(0).max(100),
  categoryScores: categoryScoresSchema,
  strengths: z.array(z.string().trim().min(1)).min(1),
  improvementAreas: z.array(z.string().trim().min(1)).min(1),
  improvedAnswerExample: z.object({
    question: z.string().trim().min(1),
    original: z.string().trim().min(1),
    improved: z.string().trim().min(1),
  }),
});
export type Assessment = z.infer<typeof assessmentSchema>;
