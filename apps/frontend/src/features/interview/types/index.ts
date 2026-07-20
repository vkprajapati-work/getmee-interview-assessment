export type InterviewStatus = 'in_progress' | 'completed';

export interface PublicQuestion {
  id: string;
  text: string;
}

export interface PublicAnswer {
  questionId: string;
  text: string;
  answeredAt: string;
}

export interface PublicInterview {
  id: string;
  userId: string;
  resumeId: string;
  targetRole: string;
  seniority: string;
  jobDescription?: string;
  /** Always exactly 5, in order. */
  questions: PublicQuestion[];
  /** Sparse — only answered questions appear. */
  answers: PublicAnswer[];
  status: InterviewStatus;
  assessmentId?: string;
  completedAt?: string;
  createdAt: string;
}

/** Body shape for `POST /interviews`. */
export interface CreateInterviewInput {
  resumeId: string;
  targetRole: string;
  seniority: string;
  jobDescription?: string;
}

/** Body shape for `POST /interviews/:id/answers`. */
export interface SaveAnswerInput {
  questionId: string;
  text: string;
}
