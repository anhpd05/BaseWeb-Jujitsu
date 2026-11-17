import type { Session, InternalRole } from "@/api/gateway";
import { HttpError, route, type Route } from "../http";
import { getIdentityStore } from "./store";
import { ACCESS_TTL_MS, REFRESH_TTL_MS, signAccessToken } from "./tokens";

// identity behind the gateway: login (bcrypt), JWT issue, refresh-token rotation with reuse detection, accounts and
// roles. Nobody calls identity at run time to check a token — the gateway verifies the JWT signature itself.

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

const rnd = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

function account(username: string) {
  const a = getIdentityStore().admins.find((x) => x.username === username);
  if (!a) throw new HttpError("Không tìm thấy tài khoản.", 404);
  return a;
}

function issue(username: string, chain = rnd()): Session {
  const a = account(username);
  const roles = [a.role as InternalRole];
  const refreshToken = rnd();
  refreshTokens.set(refreshToken, {
    username,
    chain,
    used: false,
    expiresAt: Date.now() + REFRESH_TTL_MS,
  });
  persist();
  return {
    accessToken: signAccessToken(username, roles),
    refreshToken,
    accessExpiresAt: Date.now() + ACCESS_TTL_MS,
    user: { username, fullName: a.full_name, roles },
  };
}

function login(username: string, password: string) {
  const s = getIdentityStore();
  const a = s.admins.find((x) => x.username === username);
  if (!a || s.passwords[username] !== password) throw new HttpError("Sai tên đăng nhập hoặc mật khẩu.", 401, "BAD_CREDENTIALS");
  if (!a.active) throw new HttpError("Tài khoản đang bị khóa. Liên hệ quản trị.", 403, "ACCOUNT_DISABLED");
  return issue(username);
}

/** Rotation: each refresh token works once; presenting a used one revokes the whole chain (stolen token). */
function refresh(token: string) {
  const r = refreshTokens.get(token);
  if (!r || r.expiresAt < Date.now() || revokedChains.has(r.chain)) throw new HttpError("Phiên đăng nhập đã hết hạn.", 401, "REFRESH_INVALID");
  if (r.used) {
    revokedChains.add(r.chain);
    persist();
    throw new HttpError("Phiên đăng nhập bị thu hồi do refresh token bị dùng lại.", 401, "REFRESH_REUSED");
  }
  r.used = true;
  return issue(r.username, r.chain);
}

function changePassword(username: string, current: string, next: string) {
  const s = getIdentityStore();
  if (!current || s.passwords[username] !== current) throw new HttpError("Mật khẩu hiện tại không đúng.", 400, "BAD_CREDENTIALS");
  if (next.length < 8) throw new HttpError("Mật khẩu mới tối thiểu 8 ký tự.");
  s.passwords[username] = next;
}

function role(id: number) {
  const r = getIdentityStore().roles.find((x) => x.id === id);
  if (!r) throw new HttpError("Không tìm thấy vai trò.", 404);
  return r;
}

export const identityRoutes: Route[] = [
  route("POST /auth/login", ({ body }) => login(body.username, body.password), {
    public: true,
  }),
  route("POST /auth/refresh", ({ body }) => refresh(body.refreshToken), {
    public: true,
  }),
  route(
    "POST /auth/logout",
    ({ body }) => {
      const r = refreshTokens.get(body?.refreshToken);
      if (r) revokedChains.add(r.chain);
      persist();
    },
    { public: true },
  ),
  route("POST /auth/change-password", ({ caller, body }) => changePassword(caller!.username, body.current, body.next)),
  route("GET /accounts", () => getIdentityStore().admins),
  route("PUT /accounts/:username/role", ({ params, body }) => void (account(params.username).role = body.role)),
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
