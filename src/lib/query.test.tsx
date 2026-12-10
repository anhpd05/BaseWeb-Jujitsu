import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/http/errors";
import { dismissToast, useCurrentToast } from "@/store/toast";
import { useApiMutation } from "./query";

// Chạy hook `useMutationHook` trong QueryClientProvider thật, kèm toast đang hiện; trả spy invalidateQueries.
function setup<T>(useMutationHook: () => T) {
  const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(qc, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
  const hook = renderHook(() => ({ mutation: useMutationHook(), toast: useCurrentToast() }), { wrapper });
  return { hook, invalidate };
}

afterEach(() => act(() => dismissToast()));

describe("useApiMutation", () => {
  it("toasts the success sentence built from the variables and the result, then refreshes the given queries", async () => {
    const save = vi.fn(async (name: string) => name.length);
    const { hook, invalidate } = setup(() => useApiMutation(save, { success: (name, n) => `Đã lưu ${name} (${n})`, invalidate: [["athletes"]] }));

    act(() => hook.result.current.mutation.mutate("An"));

    await waitFor(() => expect(hook.result.current.toast?.msg).toBe("Đã lưu An (2)"));
    expect(save).toHaveBeenCalledWith("An", expect.anything());
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["athletes"] });
  });

  it("shows the API error as a red toast and still refreshes every query", async () => {
    const { hook, invalidate } = setup(() => useApiMutation(() => Promise.reject(new ApiError("Hạng mục đã khóa.", 409))));

    act(() => hook.result.current.mutation.mutate(undefined));

    await waitFor(() => expect(hook.result.current.toast).toMatchObject({ msg: "Hạng mục đã khóa.", kind: "err" }));
    expect(invalidate).toHaveBeenCalledWith();
  });

  it("stays silent on error when the screen shows the error itself", async () => {
    const { hook } = setup(() => useApiMutation(() => Promise.reject(new ApiError("Sai", 400)), { toastError: false }));

    act(() => hook.result.current.mutation.mutate(undefined));

    await waitFor(() => expect(hook.result.current.mutation.isError).toBe(true));
    expect(hook.result.current.toast).toBeNull();
  });
});
