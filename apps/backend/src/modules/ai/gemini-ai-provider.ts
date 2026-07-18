import { env } from '../../config/env.js';
import { AiProviderError } from '../../shared/errors.js';
import type {
  AiProvider,
  AssessmentInput,
  QuestionGenerationInput,
  ResumeProfileInput,
} from './ai-provider.js';
import {
  assessmentSchema,
  generatedQuestionsSchema,
  resumeProfileSchema,
  type Assessment,
  type GeneratedQuestions,
  type ResumeProfile,
} from './ai.schemas.js';

const GEMINI_TIMEOUT_MS = 15_000;
const JSON_ONLY_INSTRUCTION =
  'Return ONLY raw JSON matching the shape below — no markdown fences, no commentary.';

const buildResumeProfilePrompt = ({ resumeText, targetRole }: ResumeProfileInput): string =>
  [
    'You extract a structured candidate profile from resume text for an interview-practice app.',
    `Target role: ${targetRole ?? 'unspecified'}.`,
    JSON_ONLY_INSTRUCTION,
    '{"summary": string, "skills": string[], "experience": string[]}',
    'Resume text:',
    resumeText,
  ].join('\n\n');

const buildQuestionsPrompt = ({
  profile,
  targetRole,
  seniority,
  jobDescription,
}: QuestionGenerationInput): string =>
  [
    'You generate exactly five personalised mock-interview questions.',
    `Target role: ${targetRole}. Seniority: ${seniority}.`,
    jobDescription ? `Job description: ${jobDescription}` : undefined,
    `Candidate profile: ${JSON.stringify(profile)}`,
    JSON_ONLY_INSTRUCTION,
    '["question 1", "question 2", "question 3", "question 4", "question 5"]',
  ]
    .filter(Boolean)
    .join('\n\n');

const buildAssessmentPrompt = ({ targetRole, seniority, qaPairs }: AssessmentInput): string =>
  [
    'You score a completed mock-interview session for an interview-practice app.',
    `Target role: ${targetRole}. Seniority: ${seniority}.`,
    `Questions and answers: ${JSON.stringify(qaPairs)}`,
    'Score each category 0-100.',
    JSON_ONLY_INSTRUCTION,
    '{"overallScore": number, "categoryScores": {"relevance": number, "clarity": number, "structure": number, "communication": number}, "strengths": string[], "improvementAreas": string[], "improvedAnswerExample": {"question": string, "original": string, "improved": string}}',
  ].join('\n\n');

const extractResponseText = (body: unknown): string | undefined => {
  if (typeof body !== 'object' || body === null) return undefined;
  const candidates = (body as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return undefined;
  const content = (candidates[0] as { content?: unknown })?.content;
  if (typeof content !== 'object' || content === null) return undefined;
  const parts = (content as { parts?: unknown }).parts;
  if (!Array.isArray(parts) || parts.length === 0) return undefined;
  const text = (parts[0] as { text?: unknown })?.text;
  return typeof text === 'string' ? text : undefined;
};

/** Calls the Gemini REST API directly via `fetch` — no SDK dependency, see docs/TECH_STACK.md. */
export class GeminiAiProvider implements AiProvider {
  public constructor(
    private readonly apiKey: string | undefined = env.GEMINI_API_KEY,
    private readonly model: string = env.GEMINI_MODEL,
  ) {}

  public async extractResumeProfile(input: ResumeProfileInput): Promise<ResumeProfile> {
    const raw = await this.generateJson(buildResumeProfilePrompt(input));
    return resumeProfileSchema.parse(raw);
  }

  public async generateQuestions(input: QuestionGenerationInput): Promise<GeneratedQuestions> {
    const raw = await this.generateJson(buildQuestionsPrompt(input));
    return generatedQuestionsSchema.parse(raw);
  }

  public async generateAssessment(input: AssessmentInput): Promise<Assessment> {
    const raw = await this.generateJson(buildAssessmentPrompt(input));
    return assessmentSchema.parse(raw);
  }

  private async generateJson(prompt: string): Promise<unknown> {
    if (!this.apiKey) {
      throw new AiProviderError('GEMINI_API_KEY is not configured');
    }

    let response: Response;
    try {
      response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-goog-api-key': this.apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
          signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
        },
      );
    } catch (error) {
      throw new AiProviderError(
        `Gemini request failed: ${error instanceof Error ? error.message : 'unknown error'}`,
      );
    }

    if (!response.ok) {
      throw new AiProviderError(`Gemini request failed with status ${response.status}`);
    }

    const body: unknown = await response.json();
    const text = extractResponseText(body);
    if (typeof text !== 'string') {
      throw new AiProviderError('Gemini response did not contain any text content');
    }

    try {
      return JSON.parse(text);
    } catch {
      throw new AiProviderError('Gemini response was not valid JSON');
    }
  }
}
