import { useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { GENERIC_ERROR_MESSAGE } from '@/config/constants';
import { ApiError } from '@/types/api';
import { authApi } from '../api/auth-api';
import { authKeys } from '../api/query-keys';
import type { PublicUser } from '../types';

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      queryClient.setQueryData<PublicUser | null>(authKeys.currentUser(), null);
    },
    onError: (error) => {
      const message = error instanceof ApiError ? error.message : GENERIC_ERROR_MESSAGE;
      toast.error(message);
    },
  });
}
