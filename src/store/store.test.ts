import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ISession } from "@/types/identity.auth";
import { endSessionByUser, getSession, setSession, useSession, useSessionEndedByUser } from "./session";
import { dismissToast, restoreToast, toast, useCurrentToast } from "./toast";

const session = { user: { id: "1", email: "user@gmail.com" } } as unknown as ISession;

describe("session store", () => {
  beforeEach(() => setSession(undefined));

  it("is read the same way inside React and outside it (axios)", () => {
    const { result } = renderHook(() => useSession());
    expect(result.current).toBeUndefined();
    act(() => setSession(session));
    expect(result.current).toBe(session);
    expect(getSession()).toBe(session);
  });

  it("marks a sign-out by the user so the login page does not keep ?next", () => {
    const ended = renderHook(() => useSessionEndedByUser());
    act(() => setSession(session));
    act(() => endSessionByUser());
    expect(getSession()).toBeNull();
    expect(ended.result.current).toBe(true);
    // Đăng nhập lại xóa cờ.
    act(() => setSession(session));
    expect(ended.result.current).toBe(false);
  });
});

describe("toast store", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
  });
  afterEach(() => {
    act(() => dismissToast());
    vi.useRealTimers();
  });

  it("shows the newest toast and hides it after its duration", () => {
    const { result } = renderHook(() => useCurrentToast());
    act(() => toast("Đã lưu"));
    act(() => toast("Sai mật khẩu", "err"));
    expect(result.current).toMatchObject({ msg: "Sai mật khẩu", kind: "err" });
    act(() => vi.advanceTimersByTime(5999));
    expect(result.current).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBeNull();
  });

  it("restores a still-running toast after a reload, but not an expired one", () => {
    const { result } = renderHook(() => useCurrentToast());
    sessionStorage.setItem("vijj.toast", JSON.stringify({ id: 1, msg: "Đã xóa", kind: "ok", until: Date.now() + 1000 }));
    act(() => restoreToast());
    expect(result.current?.msg).toBe("Đã xóa");

    act(() => dismissToast());
    sessionStorage.setItem("vijj.toast", JSON.stringify({ id: 2, msg: "Cũ", kind: "ok", until: Date.now() - 1 }));
    act(() => restoreToast());
    expect(result.current).toBeNull();
    expect(sessionStorage.getItem("vijj.toast")).toBeNull();
  });
});
