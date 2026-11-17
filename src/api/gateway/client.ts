import { ApiError, errorFromResponse, networkError, timeoutError } from "./errors";
import { clearSession, getSession, setSession, type Session } from "./session";
import { REQUEST_TIMEOUT_MS, send, type Target } from "./transport";

// The only HTTP client of the web app. It never calls a service directly: every path is /api/<service>/… on the
// API Gateway (or the venue laptop for live scoring), with the access JWT attached, a 10 s timeout and
// one silent refresh-token rotation when the JWT has expired.

export type Service = "identity" | "competition" | "commerce" | "scoring";
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Query = Record<string, string | number | boolean | null | undefined>;
type Options = {
  query?: Query;
  body?: unknown;
  /** Public routes (login, refresh, public pages) send no token. */ anonymous?: boolean;
};

const qs = (q?: Query) => {
  const p = new URLSearchParams();
  Object.entries(q ?? {}).forEach(([k, v]) => v !== undefined && v !== null && p.set(k, String(v)));
  const s = p.toString();
  return s ? `?${s}` : "";
};

async function wire<T>(target: Target, method: Method, path: string, opts: Options, token: string | null): Promise<T> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), REQUEST_TIMEOUT_MS);
  const headers: Record<string, string> = { Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  let res;
  try {
    res = await send(
      target,
      {
        method,
        path: path + qs(opts.query),
        headers,
        body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      },
      ctrl.signal,
    );
  } catch {
    throw ctrl.signal.aborted ? timeoutError() : networkError();
  } finally {
    clearTimeout(timer);
  }
  const data = res.body ? JSON.parse(res.body) : null;
  if (res.status >= 200 && res.status < 300) return data as T;
  throw errorFromResponse(res.status, data);
}

// One refresh at a time: parallel 401s wait for the same rotation instead of each spending the refresh token
// (a reused refresh token revokes the whole chain).
let refreshing: Promise<Session | null> | null = null;

function refreshSession(): Promise<Session | null> {
  const s = getSession();
  if (!s) return Promise.resolve(null);
  refreshing ??= wire<Session>("gateway", "POST", "/api/identity/auth/refresh", { body: { refreshToken: s.refreshToken } }, null)
    .then((next) => {
      setSession(next);
      return next;
    })
    .catch(() => {
      clearSession();
      return null;
    })
    .finally(() => (refreshing = null));
  return refreshing;
}

async function call<T>(target: Target, method: Method, path: string, opts: Options = {}): Promise<T> {
  if (opts.anonymous) return wire<T>(target, method, path, opts, null);
  let s = getSession();
  if (s && s.accessExpiresAt - Date.now() < 15_000) s = await refreshSession();
  try {
    return await wire<T>(target, method, path, opts, s?.accessToken ?? null);
  } catch (e) {
    if (!(e instanceof ApiError) || e.kind !== "unauthorized" || !s) throw e;
    const next = await refreshSession();
    if (!next) throw e;
    return wire<T>(target, method, path, opts, next.accessToken);
  }
}

/** Typed client of one service behind the gateway: `competition.get("/events")` → GET /api/competition/events. */
export function serviceClient(service: Service) {
  const p = (path: string) => `/api/${service}${path}`;
  return {
    get: <T>(path: string, query?: Query, o?: Omit<Options, "query" | "body">) => call<T>("gateway", "GET", p(path), { ...o, query }),
    post: <T = void>(path: string, body?: unknown, o?: Omit<Options, "body">) => call<T>("gateway", "POST", p(path), { ...o, body }),
    put: <T = void>(path: string, body?: unknown) => call<T>("gateway", "PUT", p(path), { body }),
    patch: <T = void>(path: string, body?: unknown) => call<T>("gateway", "PATCH", p(path), { body }),
    del: <T = void>(path: string, body?: unknown) => call<T>("gateway", "DELETE", p(path), { body }),
  };
}

/** Client of the scoring·venue laptop on the mat LAN (kênh tablet ↔ laptop; không đi qua gateway). */
export const venueClient = {
  get: <T>(path: string, query?: Query) => call<T>("venue", "GET", path, { query, anonymous: true }),
  post: <T = void>(path: string, body?: unknown) => call<T>("venue", "POST", path, { body, anonymous: true }),
};

export const identity = serviceClient("identity");
export const competition = serviceClient("competition");
export const commerce = serviceClient("commerce");
export const scoring = serviceClient("scoring");
