import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';
import { env } from '@/config/env';
import { ApiError, type ApiErrorResponse } from '@/types/api';
import { createAuthRefreshCoordinator, type RefreshableRequest } from './auth-refresh-coordinator';

export const apiClient = axios.create({
  baseURL: env.VITE_API_BASE_URL,
  withCredentials: true,
});

/** Axios request config, widened with the flag the refresh coordinator uses to mark a retry. */
interface RetryableRequestConfig extends InternalAxiosRequestConfig, RefreshableRequest {}

function toApiError(error: AxiosError<ApiErrorResponse>): Promise<never> {
  if (error.response?.data && error.response.data.success === false) {
    return Promise.reject(new ApiError(error.response.status, error.response.data.error));
  }

  return Promise.reject(
    new ApiError(error.response?.status ?? 0, {
      code: 'NETWORK_ERROR',
      message: error.message,
    }),
  );
}

// Raw calls against `apiClient` itself, not `features/auth`'s `authApi` —
// `lib/` must never import from `features/*` (see ARCHITECTURE.md's
// dependency rules), so the transparent-refresh plumbing stays self-contained
// down here even though it duplicates the `/auth/refresh` path string that
// `authApi.refresh()` also hardcodes.
const refreshCoordinator = createAuthRefreshCoordinator<RetryableRequestConfig, unknown>({
  refresh: () => apiClient.post('/auth/refresh'),
  retryRequest: (config) => apiClient.request(config),
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    const config = error.config as RetryableRequestConfig | undefined;

    if (error.response?.status === 401 && config) {
      try {
        return await refreshCoordinator.handleUnauthorized(config, error);
      } catch (unauthorizedError) {
        return toApiError(unauthorizedError as AxiosError<ApiErrorResponse>);
      }
    }

    return toApiError(error);
  },
);
