import type { MatchDTO, ResultInput, Notice } from "@/api/competition/matches";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";
import { ageGroupOf, dateOfDay, personOf, recordResult as engineRecord, resultText, sideOf, slotOf, timeOf, winText } from "./engine";
import type { BracketState, Gender, Match, MatchStatus, MockData } from "@/types/domain";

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
  const m = getCompetitionDb().matches.find((x) => x.id === id);
  if (!m) throw new HttpError("Không tìm thấy trận.", 404);
  return m;
}

// GET /events/:id/matches?published=1 — matches of published brackets (what BTC operates on).
export async function listMatches(eventId: string, opts: { publishedOnly?: boolean } = {}): Promise<MatchDTO[]> {
  const db = getCompetitionDb();
  return db.matches.filter((m) => m.event_id === eventId && (!opts.publishedOnly || m.cat.bracket === "published")).map((m) => toMatchDTO(db, m));
}

// GET /matches/:id
async function getMatch(id: string): Promise<MatchDTO> {
  return toMatchDTO(getCompetitionDb(), findMatch(id));
}

// PUT /matches/:id/result — corrects a result; the winner moves on in the bracket.
async function recordResult(id: string, input: ResultInput): Promise<Notice[]> {
  return engineRecord(getCompetitionDb(), findMatch(id), input);
}

/** Name of an entry's athlete (used by filters that search by name). */
export const entryName = (db: MockData, regId: number) =>
  personOf(
    db,
    db.regs.find((r) => r.id === regId)!,
  ).full_name;

// GET /events/:id/days — competition days (date per day number).
export async function listDays(): Promise<{ day: number; date: string }[]> {
  return getCompetitionDb().days.map((d) => ({ day: d.day, date: d.date }));
}

export const matchRoutes = [
  route("GET /events/:id/matches", ({ params, query }) => listMatches(params.id, { publishedOnly: query.get("published") === "1" })),
  route("GET /matches/:id", ({ params }) => getMatch(params.id)),
  route("PUT /matches/:id/result", ({ params, body }) => recordResult(params.id, body)),
  route("GET /days", () => listDays()),
];
