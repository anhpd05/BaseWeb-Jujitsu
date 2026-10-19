import { getCms } from "@/mocks/cms";
import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import { hhmm, minutes, slotOf, sideOf, type Side } from "@/mocks/engine";
import { toMatchDTO, type MatchDTO } from "@/features/matches";

// Match-level endpoints behind live scoring. The realtime part (clock, judge scores) lives in store.ts.

// GET /live/current — the match currently being run on the operator's mat.
export async function getCurrentLiveMatchId(): Promise<string | null> {
  await latency(80);
  const ms = getMockDb().matches;
  return (ms.find((m) => m.status === "FIGHTING" && m.slotId === "S1-1") ?? ms.find((m) => m.status === "FIGHTING"))?.id ?? null;
}

/** One mat of the day as the "choose a mat" screen shows it. */
export type MatCard = {
  slotId: string;
  name: string;
  /** "08:00 – 12:30" */
  timeRange: string;
  total: number;
  done: number;
  waiting: number;
  /** A match is being scored right now. */
  live: boolean;
  /** The match being scored, or the next one to score; null when the queue is finished. */
  next: { id: string; bout: number | null; category: string; round: string; red: Side; blue: Side; walkover: boolean } | null;
  /** Planned load for the timeline band. */
  timeline: { name: string; start: number; count: number; pace: number; started: number };
};

// GET /events/:id/mats?day=N — mats of a competition day with their queue progress.
export async function listMatCards(eventId: string, day: number): Promise<MatCard[]> {
  await latency(150);
  const db = getMockDb();
  // Mats are only seeded for the first event of the demo data.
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
        next: next ? { id: next.id, bout: next.bout_number, category: next.cat.name, round: next.roundLabel, red: sideOf(db, next, "red"), blue: sideOf(db, next, "blue"), walkover: next.result_type === "WALKOVER" } : null,
        timeline: { name: s.name, start, count: s.queue.length, pace, started: s.queue.filter((m) => m.status !== "SCHEDULED").length },
      };
    });
}

// POST /matches/:id/start — a scheduled match goes to "fighting" when the head judge takes it onto the mat.
export async function startMatch(id: string) {
  await latency(120);
  const m = getMockDb().matches.find((x) => x.id === id);
  if (!m) throw new ApiError("Không tìm thấy trận.", 404);
  if (m.status === "SCHEDULED") m.status = "FIGHTING";
}

// GET /matches/:id/next — the next scheduled match in the same mat queue, or null when the queue is finished.
export async function getNextInQueue(id: string): Promise<MatchDTO | null> {
  await latency(60);
  const db = getMockDb();
  const m = db.matches.find((x) => x.id === id);
  if (!m) throw new ApiError("Không tìm thấy trận.", 404);
  const slot = slotOf(db, m);
  const next = slot?.queue.find((z) => z.status === "SCHEDULED" && z !== m);
  return next ? toMatchDTO(db, next) : null;
}

export type ProTournament = { id: number; name: string; league: string; date: string; matchCount: number };

// GET /pro/events — PRO format events (managed in the CMS area).
export async function listProTournaments(): Promise<ProTournament[]> {
  await latency(100);
  return getCms().proEvents.map((e) => ({ id: e.id, name: e.name, league: e.league, date: e.start, matchCount: e.matches.length }));
}
