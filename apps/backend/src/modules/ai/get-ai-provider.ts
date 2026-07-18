import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import type {
  AiProvider,
  AssessmentInput,
  QuestionGenerationInput,
  ResumeProfileInput,
} from './ai-provider.js';
import { GeminiAiProvider } from './gemini-ai-provider.js';
import { MockAiProvider } from './mock-ai-provider.js';

const mockProvider = new MockAiProvider();

const logFallback = (providerName: string, method: string, error: unknown): void => {
  logger.warn('AI provider call failed, falling back to mock', {
    provider: providerName,
    method,
    message: error instanceof Error ? error.message : String(error),
  });
};

/**
 * Wraps a real provider so any failure (network error, timeout, invalid/non-Zod-shaped
 * output) falls back to the deterministic mock instead of failing the request —
 * see docs/PROJECT_CONTEXT.md §8b.
 */
export const createFallbackProvider = (provider: AiProvider, providerName: string): AiProvider => ({
  extractResumeProfile: (input: ResumeProfileInput) =>
    provider.extractResumeProfile(input).catch((error: unknown) => {
      logFallback(providerName, 'extractResumeProfile', error);
      return mockProvider.extractResumeProfile(input);
    }),
  generateQuestions: (input: QuestionGenerationInput) =>
    provider.generateQuestions(input).catch((error: unknown) => {
      logFallback(providerName, 'generateQuestions', error);
      return mockProvider.generateQuestions(input);
    }),
  generateAssessment: (input: AssessmentInput) =>
    provider.generateAssessment(input).catch((error: unknown) => {
      logFallback(providerName, 'generateAssessment', error);
      return mockProvider.generateAssessment(input);
    }),
});

export const getAiProvider = (): AiProvider => {
  if (env.AI_PROVIDER === 'gemini') {
    return createFallbackProvider(new GeminiAiProvider(), 'gemini');
  }
  return mockProvider;
};
