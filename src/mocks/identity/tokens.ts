import type { Caller } from "../http";

// Stand-in for RS256 JWTs: a readable payload plus a fake signature. The gateway "verifies" with the public key,
// i.e. checks the signature marker and the expiry, without calling identity.

const SIG = "mock-rs256";
export const ACCESS_TTL_MS = 15 * 60_000;
export const REFRESH_TTL_MS = 7 * 24 * 3600_000;

const b64 = (o: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const unb64 = (s: string) => JSON.parse(decodeURIComponent(escape(atob(s))));

export function signAccessToken(username: string, roles: string[]) {
  return `${b64({ alg: "RS256" })}.${b64({ sub: username, roles, exp: Date.now() + ACCESS_TTL_MS })}.${SIG}`;
}

/** Caller of a valid, unexpired token; null otherwise. */
export function verifyAccessToken(token: string): Caller {
  const [, payload, sig] = token.split(".");
  if (sig !== SIG || !payload) return null;
  try {
    const p = unb64(payload) as { sub: string; roles: string[]; exp: number };
    return p.exp > Date.now() ? { username: p.sub, roles: p.roles } : null;
  } catch {
    return null;
  }
}

// Đọc người gọi từ JWT admin thật của identity (payload base64url, exp tính bằng giây) khi identity chạy BE thật.
// Mock không giữ khóa công khai nên không kiểm chữ ký: chỉ dùng trong backend giả chạy ở trình duyệt, không phải lớp
// bảo mật (gateway và guard của service thật mới kiểm chữ ký).
export function readRealJwtCaller(token: string): Caller {
  const [, payload] = token.split(".");
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(payload.length / 4) * 4, "=");
    const claims = JSON.parse(atob(base64)) as { sub?: unknown; type?: unknown; roles?: unknown; exp?: unknown };
    if (typeof claims.sub !== "string" || claims.type !== "admin") return null;
    if (typeof claims.exp !== "number" || claims.exp * 1000 <= Date.now()) return null;
    const roles = Array.isArray(claims.roles) ? claims.roles.filter((role): role is string => typeof role === "string") : [];
    return { username: claims.sub, roles };
  } catch {
    return null;
  }
}
