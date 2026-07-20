import { useMutation, useQueryClient } from '@tanstack/react-query';
import { resumeApi } from '../api/resume-api';
import { resumeKeys } from '../api/query-keys';
import type { ProfileEditFormValues } from '../schemas/profile-edit-schema';

export function useUpdateResumeProfile(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (updates: ProfileEditFormValues) => resumeApi.updateProfile(id, updates),
    onSuccess: (resume) => {
      queryClient.setQueryData(resumeKeys.detail(id), resume);
    },
  });
}
