import type { CategoryScores } from '../ai/index.js';
import type { ImprovedAnswerExample } from './assessments.model.js';

export interface PublicAssessment {
  id: string;
  userId: string;
  interviewId: string;
  targetRole: string;
  seniority: string;
  overallScore: number;
  categoryScores: CategoryScores;
  strengths: string[];
  improvementAreas: string[];
  improvedAnswerExample: ImprovedAnswerExample;
  createdAt: Date;
}
