// competition · trận đấu và kết quả chính thức. Gọi BE thật (/admin/...); đổi snake_case của BE sang MatchDTO camelCase.
import { competition } from "@/lib/http";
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
  winCorner: "RED" | "BLUE";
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
  /** Position in the published mat queue, null if not published on a mat (optional: the mock backend does not send it). */
  queuePosition?: number | null;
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
  winCorner: "RED" | "BLUE" | null;
  resultType: string | null;
  resultText: string;
  winText: string;
  winMethod: string | null;
  finishRound: number | null;
  finishTime: string | null;
  referee: string | null;
};

/** Một góc đấu như BE trả (CLB là club, không phải unit). */
export interface ISideResponse {
  name: string;
  club: string;
  club_short: string;
  club_id: number | null;
  year: string;
  known: boolean;
  state: Side["state"];
}

/** Một trận như BE trả (snake_case, id là số). */
export interface IMatchResponse {
  id: number;
  event_id: number;
  category_id: number;
  category_name: string;
  category_gender: Gender | null;
  category_age_group: string;
  category_published: boolean;
  category_bracket: BracketState;
  bracket_rounds: number;
  round_number: number;
  round_label: string;
  status: MatchStatus;
  bye: boolean;
  round_robin: boolean;
  bout: number | null;
  day: number | null;
  date: string | null;
  slot_id: number | null;
  slot_name: string | null;
  /** "HH:MM". */
  time: string | null;
  /** Vị trí trong hàng đợi sàn đã chốt. */
  queue_position: number | null;
  red: ISideResponse;
  blue: ISideResponse;
  red_registration_id: number | null;
  blue_registration_id: number | null;
  red_athlete_id: number | null;
  blue_athlete_id: number | null;
  score_red: number;
  score_blue: number;
  win_corner: "RED" | "BLUE" | null;
  result_type: string | null;
  result_text: string;
  win_text: string;
  finish_round: number | null;
  finish_time: string | null;
  description: string | null;
}

const toSide = (s: ISideResponse): Side => ({ name: s.name, unit: s.club, unitShort: s.club_short, unitId: s.club_id, year: s.year, known: s.known, state: s.state });

/** Đổi trận của BE sang MatchDTO; `categoryOrder` do nơi gọi tính (BE chỉ trả danh sách đã sắp theo thứ tự hạng mục). */
export const toMatchDto = (m: IMatchResponse, categoryOrder: number): MatchDTO => ({
  id: String(m.id),
  eventId: String(m.event_id),
  categoryId: String(m.category_id),
  categoryName: m.category_name,
  categoryGender: m.category_gender,
  categoryAgeGroup: m.category_age_group,
  categoryOrder,
  categoryPublished: m.category_published,
  categoryBracket: m.category_bracket,
  bracketRounds: m.bracket_rounds,
  roundNumber: m.round_number,
  roundLabel: m.round_label,
  status: m.status,
  bye: m.bye,
  roundRobin: m.round_robin,
  bout: m.bout,
  day: m.day,
  date: m.date,
  slotId: m.slot_id === null ? null : String(m.slot_id),
  slotName: m.slot_name,
  time: m.time,
  queuePosition: m.queue_position,
  red: toSide(m.red),
  blue: toSide(m.blue),
  redEntryId: m.red_registration_id,
  blueEntryId: m.blue_registration_id,
  redAthleteId: m.red_athlete_id,
  blueAthleteId: m.blue_athlete_id,
  scoreRed: m.score_red,
  scoreBlue: m.score_blue,
  winCorner: m.win_corner,
  resultType: m.result_type,
  resultText: m.result_text,
  winText: m.win_text,
  winMethod: m.description,
  finishRound: m.finish_round,
  finishTime: m.finish_time,
  referee: null,
});

/** Matches of an event; `publishedOnly` = only categories whose bracket is published (what BTC operates on). */
export async function listMatches(eventId: string, opts: { publishedOnly?: boolean } = {}): Promise<MatchDTO[]> {
  const rows = await competition.get<IMatchResponse[]>(`/admin/events/${eventId}/matches`, {
    published: opts.publishedOnly ? 1 : undefined,
  });
  // BE đã sắp theo thứ tự hạng mục: thứ tự xuất hiện đầu tiên của hạng mục làm khóa sắp xếp.
  const order = new Map<number, number>();
  return rows.map((m) => {
    if (!order.has(m.category_id)) order.set(m.category_id, order.size);
    return toMatchDto(m, order.get(m.category_id)!);
  });
}

export const getMatch = async (id: string): Promise<MatchDTO> => toMatchDto(await competition.get<IMatchResponse>(`/admin/matches/${id}`), 0);

/** BTC corrects an official result; the winner moves on in the bracket. */
export const recordResult = async (id: string, input: ResultInput): Promise<Notice[]> => {
  const res = await competition.put<{ notices: Notice[] }>(`/admin/matches/${id}/result`, {
    win_corner: input.winCorner,
    result_type: input.resultType,
    finish_round: input.finishRound,
    finish_time: input.finishTime,
    description: input.description,
  });
  return res.notices;
};

/** Competition days (date per day number) of an event. */
export const listDays = (eventId: string) => competition.get<{ day: number; date: string }[]>(`/admin/events/${eventId}/days`);
