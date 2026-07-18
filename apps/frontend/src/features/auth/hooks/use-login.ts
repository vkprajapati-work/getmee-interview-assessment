import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { GENERIC_ERROR_MESSAGE } from '@/config/constants';
import { ApiError } from '@/types/api';
import { authApi } from '../api/auth-api';
import { authKeys } from '../api/query-keys';
import type { PublicUser } from '../types';

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (user) => {
      // The login response already carries the fresh, authoritative user —
      // write it straight into the cache instead of invalidating and paying
      // for a redundant GET /users/me round trip.
      queryClient.setQueryData<PublicUser | null>(authKeys.currentUser(), user);
    },
    onError: (error) => {
      const message = error instanceof ApiError ? error.message : GENERIC_ERROR_MESSAGE;
      toast.error(message);
    },
  });
}
