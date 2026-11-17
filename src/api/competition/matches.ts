// competition · trận đấu và kết quả chính thức (bảng matches thuộc competition; scoring chỉ báo qua S1/E1).
import { competition } from "@/api/gateway";
import type { BracketState, Gender, MatchStatus } from "@/types/domain";

/** One corner of a match as shown everywhere. */
export type Side = {
  name: string;
  unit: string;
  unitShort: string;
  unitId: number | null;
  year: string;
  /** False for BYE / "winner of #12" / TBD placeholders. */
  known: boolean;
  /** "win" | "lose" for finished matches, "tbd" for placeholders. */
  state: "win" | "lose" | "tbd" | "";
};

/** Official result of a match (BTC correction, or the head judge closing the match through scoring → E1). */
export type ResultInput = {
  winCorner: "RED" | "BLUE" | "DRAW" | null;
  resultType: string | null;
  finishRound: number | null;
  finishTime: string | null;
  description: string | null;
};
/** What the operator should know after a result is recorded (bracket advanced, conflicts…). */
export type Notice = { text: string; tone: "info" | "warn" | "err" };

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

/** Matches of an event; `publishedOnly` = only categories whose bracket is published (what BTC operates on). */
export const listMatches = (eventId: string, opts: { publishedOnly?: boolean } = {}) =>
  competition.get<MatchDTO[]>(`/events/${eventId}/matches`, {
    published: opts.publishedOnly ? 1 : undefined,
  });

export const getMatch = (id: string) => competition.get<MatchDTO>(`/matches/${id}`);

/** BTC corrects an official result; the winner moves on in the bracket. */
export const recordResult = (id: string, input: ResultInput) => competition.put<Notice[]>(`/matches/${id}/result`, input);

/** Competition days (date per day number). */
export const listDays = () => competition.get<{ day: number; date: string }[]>("/days");
