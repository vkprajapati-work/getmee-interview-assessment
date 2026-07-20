export interface CategoryScores {
  relevance: number;
  clarity: number;
  structure: number;
  communication: number;
}

export interface ImprovedAnswerExample {
  question: string;
  original: string;
  improved: string;
}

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
  createdAt: string;
}
