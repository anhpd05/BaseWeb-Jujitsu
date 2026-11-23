import type { IAccessTokenResponse, InternalRole } from "@/types/identity.auth";
import { HttpError, route, type Route } from "../http";
import { getIdentityStore } from "./store";
import { ACCESS_TTL_MS, REFRESH_TTL_MS, signAccessToken } from "./tokens";

// identity giả sau gateway, theo hợp đồng admin của BE: đăng nhập trả access token trong body; refresh token nằm trong
// "cookie" giả (sessionStorage, chỉ mock đọc), đóng vai cookie HttpOnly vijj_admin_rt mà JS của trang không đọc được.

type Refresh = {
  username: string;
  chain: string;
  used: boolean;
  expiresAt: number;
};
// identity is a server: its refresh-token table must outlive a browser reload, so the mock keeps it in sessionStorage.
const KEY = "vijj.mock.identity.tokens";
const saved = (() => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { tokens: [string, Refresh][]; revoked: string[] } | null;
  } catch {
    return null;
  }
})();
const refreshTokens = new Map<string, Refresh>(saved?.tokens ?? []);
const revokedChains = new Set<string>(saved?.revoked ?? []);
const persist = () => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ tokens: [...refreshTokens], revoked: [...revokedChains] }));
  } catch {
    // storage blocked: the table lives in memory only
  }
};

// Khóa sessionStorage thay cho cookie HttpOnly vijj_admin_rt của identity thật.
const REFRESH_COOKIE_KEY = "vijj.mock.cookie.vijj_admin_rt";

// Đọc refresh token trong cookie giả; null khi chưa đăng nhập hoặc storage bị chặn.
function readRefreshCookie(): string | null {
  try {
    return sessionStorage.getItem(REFRESH_COOKIE_KEY);
  } catch {
    return null;
  }
}

// Ghi refresh token vào cookie giả; null thì xóa (đăng xuất, token hỏng).
function writeRefreshCookie(refreshToken: string | null) {
  try {
    if (refreshToken) sessionStorage.setItem(REFRESH_COOKIE_KEY, refreshToken);
    else sessionStorage.removeItem(REFRESH_COOKIE_KEY);
  } catch {
    // storage bị chặn: không lưu được phiên giả
  }
}

const rnd = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

function account(username: string) {
  const a = getIdentityStore().admins.find((x) => x.username === username);
  if (!a) throw new HttpError("Không tìm thấy tài khoản.", 404);
  return a;
}

// Cấp access token và refresh token mới (ghi vào cookie giả). Làm mới thì giữ chuỗi và hạn tuyệt đối của phiên, như BE.
function issue(username: string, chain = rnd(), expiresAt = Date.now() + REFRESH_TTL_MS): IAccessTokenResponse {
  const admin = account(username);
  const newRefreshToken = rnd();
  refreshTokens.set(newRefreshToken, { username, chain, used: false, expiresAt });
  persist();
  writeRefreshCookie(newRefreshToken);
  return {
    access_token: signAccessToken(username, [admin.role as InternalRole]),
    token_type: "Bearer",
    expires_in: ACCESS_TTL_MS / 1000,
  };
}

// Đăng nhập admin bằng email. Sai email, sai mật khẩu, tài khoản khóa hay chưa kích hoạt đều trả cùng một 401
// INVALID_CREDENTIALS như identity thật, để không lộ lý do.
function login(email: string, password: string) {
  const s = getIdentityStore();
  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const a = s.admins.find((x) => (x.email ?? "").toLowerCase() === normalizedEmail);
  if (!a || s.passwords[a.username] !== password || a.invited || !a.active) {
    throw new HttpError("Sai email hoặc mật khẩu.", 401, "INVALID_CREDENTIALS");
  }
  a.lastLogin = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  return issue(a.username);
}

// Bản ghi của refresh token đang nằm trong cookie giả; undefined khi chưa đăng nhập hoặc token lạ.
function currentRefresh(): Refresh | undefined {
  const refreshToken = readRefreshCookie();
  return refreshToken ? refreshTokens.get(refreshToken) : undefined;
}

// Thu hồi cả chuỗi của refresh token (nếu có) rồi xóa cookie giả.
function revokeRefresh(r: Refresh | undefined) {
  if (r) revokedChains.add(r.chain);
  persist();
  writeRefreshCookie(null);
}

// Làm mới bằng refresh token trong cookie giả: mỗi token dùng một lần (dùng lại thì thu hồi cả chuỗi); hết hạn, bị thu
// hồi, hoặc tài khoản đã bị khóa thì trả 401 INVALID_REFRESH_TOKEN.
function refresh() {
  const r = currentRefresh();
  const owner = r ? getIdentityStore().admins.find((x) => x.username === r.username) : undefined;
  if (!r || r.used || r.expiresAt < Date.now() || revokedChains.has(r.chain) || !owner?.active) {
    revokeRefresh(r);
    throw new HttpError("Phiên đăng nhập đã hết hạn.", 401, "INVALID_REFRESH_TOKEN");
  }
  r.used = true;
  return issue(r.username, r.chain, r.expiresAt);
}

// Đăng xuất: thu hồi chuỗi refresh token của cookie giả rồi xóa cookie.
function logout() {
  revokeRefresh(currentRefresh());
}

// Hồ sơ admin đúng dạng GET /admin/me của identity; mock trả permissions rỗng cho mọi role.
function adminProfile(username: string) {
  const a = account(username);
  return {
    id: a.username,
    email: a.email ?? "",
    full_name: a.full_name,
    status: a.active ? "ACTIVE" : "LOCKED",
    role: a.role as InternalRole,
    permissions: [],
  };
}

function changePassword(username: string, current: string, next: string) {
  const s = getIdentityStore();
  if (!current || s.passwords[username] !== current) throw new HttpError("Mật khẩu hiện tại không đúng.", 400, "BAD_CREDENTIALS");
  if (next.length < 8) throw new HttpError("Mật khẩu mới tối thiểu 8 ký tự.");
  s.passwords[username] = next;
}

// Mời tài khoản nội bộ: username hoặc email trùng thì 409, vai trò gốc thì 403; tài khoản chờ kích hoạt.
function inviteAccount(input: { username?: string; full_name?: string; email?: string; role?: string }) {
  const s = getIdentityStore();
  const username = (input.username ?? "").trim().toLowerCase();
  const full_name = (input.full_name ?? "").trim();
  const email = (input.email ?? "").trim();
  if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new HttpError("Username 3–32 ký tự: chữ thường, số, dấu chấm, gạch.");
  if (!full_name) throw new HttpError("Nhập họ tên.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new HttpError("Email không hợp lệ.");
  if (s.admins.some((a) => a.username === username)) throw new HttpError(`Username ${username} đã tồn tại.`, 409);
  // Email là khóa đăng nhập nên không được trùng.
  if (s.admins.some((a) => (a.email ?? "").toLowerCase() === email.toLowerCase())) throw new HttpError(`Email ${email} đã được dùng.`, 409);
  const r = s.roles.find((x) => x.name === input.role);
  if (!r) throw new HttpError("Chọn vai trò.");
  if (r.root) throw new HttpError("Không mời thêm tài khoản vai trò gốc.", 403);
  s.admins.push({ username, full_name, role: r.name, desc: "Mời qua CMS", active: false, created: new Date().toISOString().slice(0, 10), email, invited: true, lastLogin: null });
  s.passwords[username] = "vijj2026";
}

function setAccountActive(callerName: string | undefined, username: string, active: boolean) {
  const a = account(username);
  if (a.username === callerName) throw new HttpError("Không tự khóa tài khoản đang đăng nhập.", 403);
  if (getIdentityStore().roles.find((r) => r.name === a.role)?.root) throw new HttpError("Không khóa tài khoản vai trò gốc.", 403);
  a.active = !!active;
  if (active) a.invited = false;
}

function role(id: number) {
  const r = getIdentityStore().roles.find((x) => x.id === id);
  if (!r) throw new HttpError("Không tìm thấy vai trò.", 404);
  return r;
}

// Bảng route của identity giả: auth admin (login, refresh, logout, me), đổi mật khẩu, tài khoản, vai trò.
export const identityRoutes: Route[] = [
  route("POST /admin/auth/login", ({ body }) => login(body?.email, body?.password), { public: true }),
  route("POST /admin/auth/refresh", () => refresh(), { public: true }),
  route("POST /admin/auth/logout", () => logout()),
  route("GET /admin/me", ({ caller }) => adminProfile(caller!.username)),
  route("POST /auth/change-password", ({ caller, body }) => changePassword(caller!.username, body.current, body.next)),
  route("GET /accounts", () => getIdentityStore().admins),
  route("PUT /accounts/:username/role", ({ params, body }) => void (account(params.username).role = body.role)),
  route("POST /accounts", ({ body }) => inviteAccount(body)),
  route("PATCH /accounts/:username", ({ params, body, caller }) => setAccountActive(caller?.username, params.username, body.active)),
  route("PATCH /roles/:id", ({ params, body }) => {
    const r = role(+params.id);
    const name = String(body.name ?? "").trim().toUpperCase().replace(/\s+/g, "_");
    if (r.system) throw new HttpError("Vai trò hệ thống không đổi tên được.", 403);
    if (!/^[A-Z0-9_]{2,32}$/.test(name)) throw new HttpError("Tên vai trò 2–32 ký tự: chữ, số, gạch dưới.");
    const s = getIdentityStore();
    if (s.roles.some((x) => x.name === name && x.id !== r.id)) throw new HttpError(`Vai trò ${name} đã tồn tại.`, 409);
    s.admins.forEach((a) => a.role === r.name && (a.role = name));
    r.name = name;
  }),
  route("DELETE /roles/:id", ({ params }) => {
    const r = role(+params.id);
    if (r.system) throw new HttpError("Vai trò hệ thống không xóa được.", 403);
    const s = getIdentityStore();
    const n = s.admins.filter((a) => a.role === r.name).length;
    if (n) throw new HttpError(`Còn ${n} tài khoản giữ vai trò này — chuyển vai trò trước.`, 409);
    s.roles = s.roles.filter((x) => x.id !== r.id);
  }),
  route("GET /roles", () => getIdentityStore().roles),
  route("PUT /roles/:id/permissions", ({ params, body }) => {
    const r = role(+params.id);
    if (r.root) throw new HttpError("Vai trò này khóa sửa.", 403, "ROLE_LOCKED");
    r.perms.forEach((g) => g.items.forEach((i) => (i.on = body.onIds.includes(i.id))));
  }),
  route("POST /roles", ({ body }) => {
    const { roles } = getIdentityStore();
    roles.push({
      id: 10 + roles.length,
      name: String(body.name).toUpperCase(),
      perms: roles[0].perms.map((g) => ({
        mod: g.mod,
        items: g.items.map((i) => ({ ...i, on: false })),
      })),
    });
  }),
];
