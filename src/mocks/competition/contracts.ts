import type { MatchDTO, ResultInput } from "@/api/competition/matches";
import type { MatCard } from "@/api/scoring/venue";
import { HttpError } from "../http";
import { hhmm, minutes, recordResult, sideOf, slotOf } from "./engine";
import { toMatchDTO } from "./matches";
import { getCompetitionDb } from "./store";

// The only doors other mock services have into competition's data — the same closed list of contracts as the
// architecture report (mục 3.2). Scoring never touches the store directly.
//   dayPackage* — what scoring·venue downloads each morning (danh sách trận, VĐV của ngày) over kênh V.
//   s1MatchStart — S1a match.start (TCP 3 s): competition marks the match as fighting; idempotent per openId.
//   e1MatchFinished — E1 match.finished (RabbitMQ): competition records the official result and advances the
//     bracket; applying the same resultVersion twice is a no-op.

const opened = new Map<string, string>(); // matchId → openId of the current opening
const applied = new Map<string, number>(); // matchId → last resultVersion applied

function findMatch(id: string) {
  const m = getCompetitionDb().matches.find((x) => x.id === id);
  if (!m) throw new HttpError("Không tìm thấy trận.", 404, "MATCH_NOT_FOUND");
  return m;
}

/** Mats of a day with their queue progress (day package). Mats are only seeded for the first demo event. */
export function dayPackageMats(eventId: string, day: number): MatCard[] {
  const db = getCompetitionDb();
  if (eventId !== "EV01") return [];
  return db.slots
    .filter((s) => s.day === day)
    .map((s) => {
      const cur = s.queue.find((m) => m.status === "FIGHTING");
      const wait = s.queue.filter((m) => m.status === "SCHEDULED");
      const next = cur ?? wait[0];
      const start = minutes(s.startTime) + s.delayMinutes;
      const pace = s.matchMin + s.restMin;
      return {
        slotId: s.slotId,
        name: s.name,
        timeRange: `${s.startTime} – ${hhmm(start + s.queue.length * pace).slice(0, 5)}`,
        total: s.queue.length,
        done: s.queue.filter((m) => m.status === "FINISHED").length,
        waiting: wait.length,
        live: !!cur,
        next: next
          ? {
              id: next.id,
              bout: next.bout_number,
              category: next.cat.name,
              round: next.roundLabel,
              red: sideOf(db, next, "red"),
              blue: sideOf(db, next, "blue"),
              walkover: next.result_type === "WALKOVER",
            }
          : null,
        timeline: {
          name: s.name,
          start,
          count: s.queue.length,
          pace,
          started: s.queue.filter((m) => m.status !== "SCHEDULED").length,
        },
      };
    });
}

/** One match of the day package. */
export const dayPackageMatch = (id: string): MatchDTO => toMatchDTO(getCompetitionDb(), findMatch(id));

/** The match currently fighting on the operator's mat (mat 1 first), if any. */
export function dayPackageCurrentMatch(): string | null {
  const ms = getCompetitionDb().matches;
  return (ms.find((m) => m.status === "FIGHTING" && m.slotId === "S1-1") ?? ms.find((m) => m.status === "FIGHTING"))?.id ?? null;
}

/** Next scheduled match in the same mat queue, or null when the queue is finished. */
export function dayPackageNext(id: string): MatchDTO | null {
  const db = getCompetitionDb();
  const m = findMatch(id);
  const next = slotOf(db, m)?.queue.find((z) => z.status === "SCHEDULED" && z !== m);
  return next ? toMatchDTO(db, next) : null;
}

/** Minimal match facts for scoring's own score sheets. */
export function matchByBout(eventId: string, bout: string) {
  const db = getCompetitionDb();
  const m = db.matches.find((x) => x.event_id === eventId && String(x.bout_number) === bout);
  if (!m) return null;
  return {
    status: m.status,
    sr: m.sr,
    sb: m.sb,
    resultType: m.result_type,
    winCorner: m.win_corner,
    match: {
      category: m.cat.name,
      round: m.roundLabel,
      red: sideOf(db, m, "red").name,
      blue: sideOf(db, m, "blue").name,
    },
  };
}

/** S1a match.start — idempotent: re-sending the same openId changes nothing. */
export function s1MatchStart(matchId: string, openId: string) {
  const m = findMatch(matchId);
  if (opened.get(matchId) === openId) return;
  if (m.status === "FINISHED") throw new HttpError("Trận đã có kết quả chính thức.", 409, "MATCH_FINISHED");
  opened.set(matchId, openId);
  if (m.status === "SCHEDULED") m.status = "FIGHTING";
}

/** E1 match.finished — records the official result once per resultVersion. */
export function e1MatchFinished(e: { matchId: string; resultVersion: number; result: ResultInput }) {
  if ((applied.get(e.matchId) ?? 0) >= e.resultVersion) return;
  recordResult(getCompetitionDb(), findMatch(e.matchId), e.result);
  applied.set(e.matchId, e.resultVersion);
}
