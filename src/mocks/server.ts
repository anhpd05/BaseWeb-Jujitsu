import type { WireRequest, WireResponse } from "@/api/gateway/transport";
import { HttpError, type Route } from "./http";
import { commerceRoutes } from "./commerce/routes";
import { competitionRoutes } from "./competition/routes";
import { identityRoutes } from "./identity/routes";
import { verifyAccessToken } from "./identity/tokens";
import { scoringRoutes } from "./scoring/routes";
import { venueRoutes } from "./scoring/venue-routes";

// In-browser stand-in for everything behind https://api.<domain> and for the venue laptop:
//   gateway: /api/<service>/<path> → JWT check (public key, no call to identity) → the service's route table.
//   venue:   routes of scoring·venue on the mat LAN.
// Requests and responses cross this boundary as JSON text, exactly like the network, so no object is ever
// shared between the UI and a mock service.

const SERVICES: Record<string, Route[]> = {
  identity: identityRoutes,
  competition: competitionRoutes,
  commerce: commerceRoutes,
  scoring: scoringRoutes,
};

/** Simulated network + service time, so loading and pending states are exercised. */
const delay = (method: string) => new Promise<void>((r) => setTimeout(r, method === "GET" ? 120 : 380));

function match(routes: Route[], method: string, path: string) {
  for (const r of routes) {
    if (r.method !== method) continue;
    const a = r.path.split("/");
    const b = path.split("/");
    if (a.length !== b.length) continue;
    const params: Record<string, string> = {};
    if (a.every((seg, i) => (seg.startsWith(":") ? ((params[seg.slice(1)] = decodeURIComponent(b[i])), true) : seg === b[i]))) return { route: r, params };
  }
  return null;
}

const json = (status: number, body: unknown): WireResponse => ({
  status,
  body: body === undefined ? "" : JSON.stringify(body),
});

export async function handle(target: "gateway" | "venue", req: WireRequest, signal: AbortSignal): Promise<WireResponse> {
  await delay(req.method);
  if (signal.aborted) throw new DOMException("aborted", "AbortError");
  const url = new URL(req.path, "http://mock");
  let routes: Route[];
  let path = url.pathname;
  if (target === "venue") routes = venueRoutes;
  else {
    const m = /^\/api\/([a-z]+)(\/.*)$/.exec(path);
    if (!m || !SERVICES[m[1]]) return json(404, { message: "Không có route này trên API Gateway." });
    routes = SERVICES[m[1]];
    path = m[2];
  }
  const found = match(routes, req.method, path);
  if (!found)
    return json(404, {
      message: `Không có route ${req.method} ${url.pathname}.`,
    });

  let caller = null;
  if (target === "gateway" && !found.route.public) {
    const token = req.headers.Authorization?.replace(/^Bearer /, "");
    caller = token ? verifyAccessToken(token) : null;
    if (!caller)
      return json(401, {
        message: "Phiên đăng nhập đã hết hạn.",
        code: "TOKEN_INVALID",
      });
  }
  try {
    const out = await found.route.handler({
      params: found.params,
      query: url.searchParams,
      body: req.body ? JSON.parse(req.body) : undefined,
      caller,
    });
    return json(out === undefined ? 204 : 200, out ?? undefined);
  } catch (e) {
    if (e instanceof HttpError) return json(e.status, { message: e.message, code: e.code });
    console.error("[mock]", req.method, req.path, e);
    return json(500, { message: "Lỗi máy chủ." });
  }
}
