"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { VENUE_MODE } from "@/lib/venue-mode";

// Chế độ venue: proxy không kiểm đăng nhập cloud cho màn bàn (Bàn điều khiển, Tablet); AuthProvider kiểm token bàn, chưa có
// thì về /login. Backend giả: màn mở tự do như cũ.
export function VenueAuthGate({ children }: { children: ReactNode }) {
  return VENUE_MODE ? <AuthProvider area="headjudge">{children}</AuthProvider> : <>{children}</>;
}
