import axios, { type AxiosError } from 'axios';
import { env } from '@/config/env';
import { ApiError, type ApiErrorResponse } from '@/types/api';

export const apiClient = axios.create({
  baseURL: env.VITE_API_BASE_URL,
  withCredentials: true,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorResponse>) => {
    if (error.response?.data && error.response.data.success === false) {
      return Promise.reject(new ApiError(error.response.status, error.response.data.error));
    }

    return Promise.reject(
      new ApiError(error.response?.status ?? 0, {
        code: 'NETWORK_ERROR',
        message: error.message,
      }),
    );
  },
);
