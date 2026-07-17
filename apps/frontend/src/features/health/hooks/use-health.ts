import { useQuery } from '@tanstack/react-query';
import { healthApi } from '../api/health-api';
import { healthKeys } from '../api/query-keys';

export function useHealthStatus() {
  return useQuery({
    queryKey: healthKeys.all,
    queryFn: healthApi.get,
    staleTime: 30_000,
    retry: 1,
  });
}
