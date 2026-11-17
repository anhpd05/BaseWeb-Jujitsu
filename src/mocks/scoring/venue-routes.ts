import type { ResultInput } from "@/api/competition/matches";
import { dayPackageCurrentMatch, dayPackageMatch, dayPackageMats, dayPackageNext, e1MatchFinished, s1MatchStart } from "../competition/contracts";
import { route } from "../http";

// scoring·venue — the laptop at the mat. It serves the console from the day package and forwards to the backend:
// opening a match → (kênh V) writer → S1a match.start → competition; closing it → writer → E1 match.finished.
// The real laptop queues these when the Internet is down; the mock forwards immediately.

let resultVersion = 0;

function finish(matchId: string, result: ResultInput) {
  const next = dayPackageNext(matchId);
  e1MatchFinished({ matchId, resultVersion: ++resultVersion, result });
  if (next) s1MatchStart(next.id, `auto-${next.id}`);
  return { next: next ? dayPackageMatch(next.id) : null };
}

export const venueRoutes = [
  route("GET /mats", ({ query }) => dayPackageMats(query.get("eventId") ?? "", +(query.get("day") ?? 1))),
  route("GET /mats/current", () => dayPackageCurrentMatch()),
  route("GET /matches/:id", ({ params }) => dayPackageMatch(params.id)),
  route("GET /matches/:id/next", ({ params }) => dayPackageNext(params.id)),
  route("POST /matches/:id/open", ({ params, body }) => s1MatchStart(params.id, body.openId)),
  route("POST /matches/:id/finish", ({ params, body }) => finish(params.id, body)),
];
