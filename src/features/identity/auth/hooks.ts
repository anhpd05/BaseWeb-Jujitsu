"use client";

import { useApiMutation } from "@/lib/query";
import * as api from "@/api/identity/auth";

export const useChangePassword = () =>
  useApiMutation((v: { current: string; next: string }) => api.changePassword(v.current, v.next), { success: () => "Đã đổi mật khẩu.", invalidate: [] });
