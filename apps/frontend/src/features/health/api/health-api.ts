import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';
import type { HealthStatus } from '../types';

export const healthApi = {
  async get(): Promise<HealthStatus> {
    const { data } = await apiClient.get<ApiSuccessResponse<HealthStatus>>('/health');
    return data.data;
  },
};
