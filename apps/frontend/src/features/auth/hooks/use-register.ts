import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { GENERIC_ERROR_MESSAGE } from '@/config/constants';
import { ApiError } from '@/types/api';
import { authApi } from '../api/auth-api';
import { authKeys } from '../api/query-keys';
import type { PublicUser } from '../types';

export function useRegister() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.register,
    onSuccess: (user) => {
      // Registration logs the user in too (the backend sets the same cookie),
      // so seed the cache the same way login does.
      queryClient.setQueryData<PublicUser | null>(authKeys.currentUser(), user);
    },
    onError: (error) => {
      const message = error instanceof ApiError ? error.message : GENERIC_ERROR_MESSAGE;
      toast.error(message);
    },
  });
}
