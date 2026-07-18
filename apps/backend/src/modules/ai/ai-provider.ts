import type { Assessment, GeneratedQuestions, ResumeProfile } from './ai.schemas.js';

export interface ResumeProfileInput {
  resumeText: string;
  targetRole?: string;
}

export interface QuestionGenerationInput {
  profile: ResumeProfile;
  targetRole: string;
  seniority: string;
  jobDescription?: string;
}

export interface QuestionAnswerPair {
  question: string;
  answer: string;
}

export interface AssessmentInput {
  targetRole: string;
  seniority: string;
  qaPairs: QuestionAnswerPair[];
}

export interface AiProvider {
  extractResumeProfile(input: ResumeProfileInput): Promise<ResumeProfile>;
  generateQuestions(input: QuestionGenerationInput): Promise<GeneratedQuestions>;
  generateAssessment(input: AssessmentInput): Promise<Assessment>;
}
