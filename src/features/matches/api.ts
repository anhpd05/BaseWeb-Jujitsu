import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import { ageGroupOf, dateOfDay, personOf, recordResult as engineRecord, resultText, sideOf, slotOf, timeOf, winText, type Notice, type ResultInput, type Side } from "@/mocks/engine";
import type { BracketState, Gender, Match, MatchStatus, MockData } from "@/types/domain";

export type { Side, Notice, ResultInput };

/** One match as every screen shows it (bracket boxes, schedule cards, tables, scoreboards). */
export type MatchDTO = {
  id: string;
  eventId: string;
  categoryId: string;
  categoryName: string;
  categoryGender: Gender | null;
  categoryAgeGroup: string;
  /** Category display order, for sorting. */
  categoryOrder: number;
  categoryPublished: boolean;
  categoryBracket: BracketState;
  /** KO: number of rounds of the bracket (to say "N rounds before the final"). */
  bracketRounds: number;
  roundNumber: number;
  roundLabel: string;
  status: MatchStatus;
  bye: boolean;
  roundRobin: boolean;
  bout: number | null;
  day: number | null;
  date: string | null;
  slotId: string | null;
  slotName: string | null;
  /** Planned start "HH:MM" from the mat queue, null if not placed. */
  time: string | null;
  red: Side;
  blue: Side;
  /** Registration ids of both corners (null for placeholders), for client-side filters. */
  redEntryId: number | null;
  blueEntryId: number | null;
  /** Athlete ids of both corners (an athlete can be in several categories). */
  redAthleteId: number | null;
  blueAthleteId: number | null;
  scoreRed: number;
  scoreBlue: number;
  winCorner: "RED" | "BLUE" | "DRAW" | null;
  resultType: string | null;
  resultText: string;
  winText: string;
  winMethod: string | null;
  finishRound: number | null;
  finishTime: string | null;
  referee: string | null;
};

export function toMatchDTO(db: MockData, m: Match): MatchDTO {
  return {
    id: m.id,
    eventId: m.event_id,
    categoryId: m.catId,
    categoryName: m.cat.name,
    categoryGender: m.cat.gender,
    categoryAgeGroup: ageGroupOf(db, m.cat),
    categoryOrder: m.cat.order,
    categoryPublished: m.cat.bracket === "published",
    categoryBracket: m.cat.bracket,
    bracketRounds: db.brackets[m.catId]?.rounds.length ?? 0,
    roundNumber: m.round_number,
    roundLabel: m.roundLabel,
    status: m.status,
    bye: !!m.bye,
    roundRobin: !!m.rr,
    bout: m.bout_number,
    day: m.day ?? null,
    date: dateOfDay(db, m.day),
    slotId: m.slotId ?? null,
    slotName: slotOf(db, m)?.name ?? null,
    time: timeOf(db, m),
    red: sideOf(db, m, "red"),
    blue: sideOf(db, m, "blue"),
    redEntryId: m.red?.id ?? null,
    blueEntryId: m.blue?.id ?? null,
    redAthleteId: m.red?.tttc_athlete_id ?? null,
    blueAthleteId: m.blue?.tttc_athlete_id ?? null,
    scoreRed: m.sr,
    scoreBlue: m.sb,
    winCorner: m.win_corner,
    resultType: m.result_type,
    resultText: resultText(m),
    winText: winText(m),
    winMethod: m.win_method_desc,
    finishRound: m.finish_round,
    finishTime: m.finish_time,
    referee: m.referee ?? null,
  };
}

function findMatch(id: string) {
  const m = getMockDb().matches.find((x) => x.id === id);
  if (!m) throw new ApiError("Không tìm thấy trận.", 404);
  return m;
}

// GET /events/:id/matches?published=1 — matches of published brackets (what BTC operates on).
export async function listMatches(eventId: string, opts: { publishedOnly?: boolean } = {}): Promise<MatchDTO[]> {
  await latency(150);
  const db = getMockDb();
  return db.matches.filter((m) => m.event_id === eventId && (!opts.publishedOnly || m.cat.bracket === "published")).map((m) => toMatchDTO(db, m));
}

// GET /matches/:id
export async function getMatch(id: string): Promise<MatchDTO> {
  await latency(80);
  return toMatchDTO(getMockDb(), findMatch(id));
}

// PUT /matches/:id/result — corrects a result; the winner moves on in the bracket.
export async function recordResult(id: string, input: ResultInput): Promise<Notice[]> {
  await latency();
  return engineRecord(getMockDb(), findMatch(id), input);
}

export type JudgeScore = { judge: string; approved: boolean; red: ScoreLine; blue: ScoreLine };
type ScoreLine = { tech: number; win: number; pen: number; fin: number };

export type ScoreLookup =
  | { state: "notfound" }
  | { state: "nopoints"; match: { category: string; round: string; red: string; blue: string } }
  | { state: "ok"; source: "live" | "archive"; match: { category: string; round: string; red: string; blue: string }; judges: JudgeScore[] };

// GET /events/:id/scores?bout=12 — per-judge score sheet (live store while fighting, archive after).
export async function lookupScore(eventId: string, bout: string): Promise<ScoreLookup> {
  await latency(150);
  const db = getMockDb();
  const m = db.matches.find((x) => x.event_id === eventId && String(x.bout_number) === bout);
  if (!m) return { state: "notfound" };
  const match = { category: m.cat.name, round: m.roundLabel, red: sideOf(db, m, "red").name, blue: sideOf(db, m, "blue").name };
  if (m.status !== "FINISHED" && m.status !== "FIGHTING") return { state: "nopoints", match };
  const fin = (k: "RED" | "BLUE") => (m.result_type === "SUBMISSION" && m.win_corner === k ? 1 : 0);
  const judges = ["J1", "J2", "J3"].map((judge, i) => {
    const sr = Math.max(0, m.sr + (i === 1 ? 1 : i === 2 ? -1 : 0));
    const sb = Math.max(0, m.sb + (i === 2 ? 1 : 0));
    return {
      judge,
      approved: m.status === "FINISHED" || i < 2,
      red: { tech: sr, win: Math.floor(sr / 3), pen: i === 1 ? 1 : 0, fin: fin("RED") },
      blue: { tech: sb, win: Math.floor(sb / 3), pen: i === 0 ? 1 : 0, fin: fin("BLUE") },
    };
  });
  return { state: "ok", source: m.status === "FIGHTING" ? "live" : "archive", match, judges };
}

// GET /events/:id/scores/export?day=1 — score history file. (Prototype: nothing is downloaded.)
export async function exportScoreHistory(_eventId: string, day: number) {
  await latency();
  return day;
}

/** Name of an entry's athlete (used by filters that search by name). */
export const entryName = (db: MockData, regId: number) => personOf(db, db.regs.find((r) => r.id === regId)!).full_name;

// GET /events/:id/days — competition days (date per day number).
export async function listDays(): Promise<{ day: number; date: string }[]> {
  await latency(80);
  return getMockDb().days.map((d) => ({ day: d.day, date: d.date }));
}
