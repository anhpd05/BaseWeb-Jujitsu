// identity · đăng nhập tài khoản nội bộ (báo cáo kiến trúc, mục 3.1): bcrypt ở identity, JWT RS256 15 phút,
// refresh token 7 ngày xoay vòng (dùng lại token cũ thì cả chuỗi bị thu hồi). Giám định không có tài khoản: vào
// bằng PIN tại laptop sân.
import { clearSession, getSession, identity, setSession, type Session } from "@/api/gateway";

/** Signs in and keeps the session (access + refresh token) for the gateway client. */
export async function login(username: string, password: string) {
  const s = await identity.post<Session>("/auth/login", { username, password }, { anonymous: true });
  setSession(s);
  return s;
}

/** Revokes the refresh-token chain on identity, then forgets the session locally (even if the call fails). */
export async function logout() {
  const s = getSession();
  try {
    if (s) await identity.post("/auth/logout", { refreshToken: s.refreshToken }, { anonymous: true });
  } finally {
    clearSession();
  }
}

/** The signed-in account changes its own password. */
export const changePassword = (current: string, next: string) => identity.post("/auth/change-password", { current, next });
