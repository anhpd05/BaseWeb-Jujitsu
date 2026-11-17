// Where requests go. The web app has exactly two network targets (báo cáo kiến trúc, Hình 1–2, 6):
//   gateway — https://api.<domain> → nginx → API Gateway → /api/<service>/…   (NEXT_PUBLIC_API_URL)
//   venue   — the scoring·venue laptop on the mat LAN, no Internet needed     (NEXT_PUBLIC_VENUE_URL)
// With NEXT_PUBLIC_API_MOCK=1 (the default while no URL is set) both are answered in the browser by src/mocks,
// which plays the gateway and the four services behind it. Nothing else changes between mock and real.

export type Target = "gateway" | "venue";
export type WireRequest = {
  method: string;
  path: string;
  headers: Record<string, string>;
  body?: string;
};
export type WireResponse = { status: number; body: string };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";
const VENUE_URL = process.env.NEXT_PUBLIC_VENUE_URL ?? "";
export const MOCK_API = process.env.NEXT_PUBLIC_API_MOCK ? process.env.NEXT_PUBLIC_API_MOCK !== "0" : !API_URL;

/** Client-side timeout; equals the gateway's own 10 s cut-off so the browser never waits longer than the gateway. */
export const REQUEST_TIMEOUT_MS = 10_000;

export async function send(target: Target, req: WireRequest, signal: AbortSignal): Promise<WireResponse> {
  if (MOCK_API) {
    const mock = await import("@/mocks/server");
    return mock.handle(target, req, signal);
  }
  const res = await fetch((target === "gateway" ? API_URL : VENUE_URL) + req.path, { method: req.method, headers: req.headers, body: req.body, signal });
  return { status: res.status, body: await res.text() };
}
