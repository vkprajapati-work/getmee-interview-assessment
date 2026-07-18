import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/types/api';
import { authApi } from '../api/auth-api';
import { authKeys } from '../api/query-keys';
import type { PublicUser } from '../types';

/**
 * The current authenticated user, or `null` once resolved-but-unauthenticated
 * (either a real 401 from the server, or a client-side logout — see
 * use-logout.ts). Never retries a 401 — that's an expected, not a transient,
 * outcome — but retries once on a network/server error.
 */
export function useCurrentUser() {
  return useQuery<PublicUser | null, ApiError>({
    queryKey: authKeys.currentUser(),
    queryFn: authApi.getCurrentUser,
    staleTime: 60_000,
    retry: (failureCount, error) => {
      if (error instanceof ApiError && error.status === 401) {
        return false;
      }
      return failureCount < 1;
    },
  });
}
