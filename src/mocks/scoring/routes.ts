import type { ScoreLookup } from "@/api/scoring/scores";
import { matchByBout } from "../competition/contracts";
import { route } from "../http";

// scoring behind the gateway (scoring·writer / scoring·live): score sheets kept in scoring_db. Match facts come from
// the day package competition hands out; the sheets themselves are simulated from the match score.

function lookupScore(eventId: string, bout: string): ScoreLookup {
  const m = matchByBout(eventId, bout);
  if (!m) return { state: "notfound" };
  if (m.status !== "FINISHED" && m.status !== "FIGHTING") return { state: "nopoints", match: m.match };
  const fin = (k: "RED" | "BLUE") => (m.resultType === "SUBMISSION" && m.winCorner === k ? 1 : 0);
  const judges = ["J1", "J2", "J3"].map((judge, i) => {
    const sr = Math.max(0, m.sr + (i === 1 ? 1 : i === 2 ? -1 : 0));
    const sb = Math.max(0, m.sb + (i === 2 ? 1 : 0));
    return {
      judge,
      approved: m.status === "FINISHED" || i < 2,
      red: {
        tech: sr,
        win: Math.floor(sr / 3),
        pen: i === 1 ? 1 : 0,
        fin: fin("RED"),
      },
      blue: {
        tech: sb,
        win: Math.floor(sb / 3),
        pen: i === 0 ? 1 : 0,
        fin: fin("BLUE"),
      },
    };
  });
  return {
    state: "ok",
    source: m.status === "FIGHTING" ? "live" : "archive",
    match: m.match,
    judges,
  };
}

export const scoringRoutes = [
  route("GET /events/:id/scores", ({ params, query }) => lookupScore(params.id, query.get("bout") ?? "")),
  route("POST /events/:id/scores/export", ({ body }) => body.day as number),
];
