"use client";

import { useMutation, useQueryClient, type NetworkMode } from "@tanstack/react-query";
import { useToast } from "@/store/toast";

/**
 * Standard mutation: shows `success(vars, result)` as a toast (skip by returning ""), the server message on error,
 * then refetches. Many screens show the same records (counts, badges, brackets…), so by default every active
 * query is refetched; pass `invalidate` to narrow it once the real API makes that worthwhile.
 */
export function useApiMutation<V, R = void>(
  fn: (vars: V) => Promise<R>,
  opts: {
    success?: (vars: V, result: R) => string;
    invalidate?: readonly unknown[][];
    /** Set false when the screen shows the error itself (e.g. inline in a form). */
    toastError?: boolean;
    /** "always": gọi kể cả khi trình duyệt báo mất mạng (laptop sân ở localhost). */
    networkMode?: NetworkMode;
  } = {},
) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    networkMode: opts.networkMode,
    onSuccess: (result, vars) => {
      const msg = opts.success?.(vars, result);
      if (msg) toast(msg);
    },
    onError: (e) => opts.toastError !== false && toast(e.message, "err"),
    onSettled: () => {
      if (opts.invalidate) opts.invalidate.forEach((queryKey) => qc.invalidateQueries({ queryKey }));
      else qc.invalidateQueries();
    },
  });
}
