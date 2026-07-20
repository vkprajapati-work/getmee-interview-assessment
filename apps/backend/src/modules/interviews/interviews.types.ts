import type { InterviewStatus } from './interviews.model.js';

export interface PublicQuestion {
  id: string;
  text: string;
}

export interface PublicAnswer {
  questionId: string;
  text: string;
  answeredAt: Date;
}

export interface PublicInterview {
  id: string;
  userId: string;
  resumeId: string;
  targetRole: string;
  seniority: string;
  jobDescription?: string;
  questions: PublicQuestion[];
  answers: PublicAnswer[];
  status: InterviewStatus;
  assessmentId?: string;
  completedAt?: Date;
  createdAt: Date;
}
