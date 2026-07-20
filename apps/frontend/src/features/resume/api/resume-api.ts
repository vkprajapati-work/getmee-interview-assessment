import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';
import type { PublicResume, UpdateResumeProfileInput } from '../types';

export const resumeApi = {
  async upload(file: File, idempotencyKey: string): Promise<PublicResume> {
    const formData = new FormData();
    formData.append('resume', file);

    // Don't set Content-Type by hand — axios/the browser derives the
    // multipart boundary from the FormData instance, and overriding it here
    // would drop that boundary parameter.
    const { data } = await apiClient.post<ApiSuccessResponse<PublicResume>>('/resumes', formData, {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    return data.data;
  },

  async getById(id: string): Promise<PublicResume> {
    const { data } = await apiClient.get<ApiSuccessResponse<PublicResume>>(`/resumes/${id}`);
    return data.data;
  },

  async updateProfile(id: string, updates: UpdateResumeProfileInput): Promise<PublicResume> {
    const { data } = await apiClient.patch<ApiSuccessResponse<PublicResume>>(
      `/resumes/${id}`,
      updates,
    );
    return data.data;
  },
};
