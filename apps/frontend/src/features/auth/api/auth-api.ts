import { apiClient } from '@/lib/api-client';
import type { ApiSuccessResponse } from '@/types/api';
import type { LoginFormValues } from '../schemas/login-schema';
import type { RegisterFormValues } from '../schemas/register-schema';
import type { PublicUser } from '../types';

export const authApi = {
  async register(input: RegisterFormValues): Promise<PublicUser> {
    const { data } = await apiClient.post<ApiSuccessResponse<PublicUser>>('/auth/register', input);
    return data.data;
  },

  async login(input: LoginFormValues): Promise<PublicUser> {
    const { data } = await apiClient.post<ApiSuccessResponse<PublicUser>>('/auth/login', input);
    return data.data;
  },

  /**
   * Exchanges the (httpOnly, opaque) `refreshToken` cookie for a fresh
   * access+refresh pair. Not called directly for transparent mid-session
   * refresh — `lib/api-client.ts`'s response interceptor does that with its
   * own raw call so `lib/` never has to import from `features/auth` — this
   * exists for the same reason `login`/`register` do: a direct, explicit way
   * to hit the endpoint (e.g. an app-level "restore session" bootstrap).
   */
  async refresh(): Promise<PublicUser> {
    const { data } = await apiClient.post<ApiSuccessResponse<PublicUser>>('/auth/refresh');
    return data.data;
  },

  async logout(): Promise<{ loggedOut: boolean }> {
    const { data } =
      await apiClient.post<ApiSuccessResponse<{ loggedOut: boolean }>>('/auth/logout');
    return data.data;
  },

  async getCurrentUser(): Promise<PublicUser> {
    const { data } = await apiClient.get<ApiSuccessResponse<PublicUser>>('/users/me');
    return data.data;
  },
};
