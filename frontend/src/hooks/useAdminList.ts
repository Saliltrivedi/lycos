'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { api, ApiError, toQuery } from '@/lib/admin-api';
import type { ApiResponse } from '@/types';

export function useAdminList<T>(endpoint: string, params: Record<string, unknown>, enabled = true) {
  return useQuery({
    queryKey: [endpoint, params],
    queryFn: () => api.get<T[]>(`${endpoint}${toQuery(params)}`),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Mutation with toast feedback and cache invalidation for an endpoint. */
export function useAdminMutation<TVars, TData = unknown>(
  endpoint: string,
  fn: (vars: TVars) => Promise<ApiResponse<TData>>,
  opts: { onSuccess?: (res: ApiResponse<TData>, vars: TVars) => void; silent?: boolean; invalidate?: string[] } = {},
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (res, vars) => {
      if (!opts.silent) toast.success(res.message || 'Saved');
      [endpoint, ...(opts.invalidate ?? [])].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      opts.onSuccess?.(res, vars);
    },
    onError: (err: unknown) => {
      const e = err as ApiError;
      toast.error(e.fieldErrors?.length ? `${e.message}: ${e.fieldErrors[0]!.message}` : e.message || 'Something went wrong');
    },
  });
}

export { api };
