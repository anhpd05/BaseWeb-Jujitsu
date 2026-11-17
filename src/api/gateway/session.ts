"use client";

import { useSyncExternalStore } from "react";

// Session of an internal account, issued by identity (mục 3.1): access JWT valid 15 minutes, refresh token valid
// 7 days and rotated on every use. The gateway checks the JWT signature with identity's public key, so nothing here
// calls identity per request. In production the refresh token belongs in an httpOnly cookie set through the gateway;
// the mock keeps it in sessionStorage so a reload does not sign the user out.

export type InternalRole = "SUPER_ADMIN" | "ADMIN" | "STAFF" | "HEAD_REFEREE";

export type SessionUser = {
  username: string;
  fullName: string;
  roles: InternalRole[];
};

export type Session = {
  accessToken: string;
  refreshToken: string;
  /** Epoch ms when the access token expires. */
  accessExpiresAt: number;
  user: SessionUser;
};

const KEY = "vijj.session";
const listeners = new Set<() => void>();
let current: Session | null | undefined;

function read(): Session | null {
  if (current !== undefined) return current;
  if (typeof window === "undefined") return null;
  try {
    current = JSON.parse(window.sessionStorage.getItem(KEY) ?? "null");
  } catch {
    current = null;
  }
  return current ?? null;
}

export const getSession = () => read();

export function setSession(s: Session | null) {
  current = s;
  try {
    if (s) window.sessionStorage.setItem(KEY, JSON.stringify(s));
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // storage blocked: the session still lives in memory for this tab
  }
  listeners.forEach((l) => l());
}

export const clearSession = () => setSession(null);

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Current session; `undefined` during server render and the first client render (not read yet). */
export function useSession(): Session | null | undefined {
  return useSyncExternalStore(subscribe, read, () => undefined);
}
