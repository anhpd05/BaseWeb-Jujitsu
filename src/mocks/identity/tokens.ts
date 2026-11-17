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
