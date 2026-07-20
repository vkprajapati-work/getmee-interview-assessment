import { apiClient } from '@/lib/api-client';
import type { PublicAssessment } from '@/features/assessment';
import type { ApiSuccessResponse } from '@/types/api';
import type { CreateInterviewInput, PublicInterview, SaveAnswerInput } from '../types';

export const interviewApi = {
  async create(input: CreateInterviewInput, idempotencyKey: string): Promise<PublicInterview> {
    const { data } = await apiClient.post<ApiSuccessResponse<PublicInterview>>(
      '/interviews',
      input,
      { headers: { 'Idempotency-Key': idempotencyKey } },
    );
    return data.data;
  },

  async getById(id: string): Promise<PublicInterview> {
    const { data } = await apiClient.get<ApiSuccessResponse<PublicInterview>>(`/interviews/${id}`);
    return data.data;
  },

  async saveAnswer(interviewId: string, input: SaveAnswerInput): Promise<PublicInterview> {
    const { data } = await apiClient.post<ApiSuccessResponse<PublicInterview>>(
      `/interviews/${interviewId}/answers`,
      input,
    );
    return data.data;
  },

  async complete(interviewId: string): Promise<PublicAssessment> {
    const { data } = await apiClient.post<ApiSuccessResponse<PublicAssessment>>(
      `/interviews/${interviewId}/complete`,
    );
    return data.data;
  },
};
