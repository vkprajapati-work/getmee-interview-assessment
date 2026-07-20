import { apiClient } from '@/lib/api-client';
import type { ApiPaginatedResponse, ApiSuccessResponse, PaginationMeta } from '@/types/api';
import type { AssessmentListParams } from './query-keys';
import type { PublicAssessment } from '../types';

export interface AssessmentListResult {
  items: PublicAssessment[];
  meta: PaginationMeta;
}

export const assessmentApi = {
  async getById(id: string): Promise<PublicAssessment> {
    const { data } = await apiClient.get<ApiSuccessResponse<PublicAssessment>>(
      `/assessments/${id}`,
    );
    return data.data;
  },

  async list({ page, limit }: AssessmentListParams): Promise<AssessmentListResult> {
    const { data } = await apiClient.get<ApiPaginatedResponse<PublicAssessment[]>>('/assessments', {
      params: { page, limit },
    });
    return { items: data.data, meta: data.meta };
  },
};
