// competition · nhánh PRO: hệ thống giải (league), event PRO đơn ngày và thẻ đấu, võ sĩ PRO, bảng xếp hạng.
// Event PRO không dùng lịch nhiều ngày/sàn của giải phong trào: thẻ đấu là danh sách trận xếp theo thứ tự.
import { competition } from "@/api/gateway";

export type LeagueKind = "PRO_EVENT" | "PRO_ROAD" | "AMATEUR_MULTI" | "AMATEUR_REGION";

/** `events`: giải/event đã tổ chức trong hệ thống (lịch sử + event PRO đang có). */
export type League = { id: string; name: string; kind: LeagueKind; season: string; active: boolean; events: number };
export type LeagueInput = { name: string; kind: LeagueKind; season: string; active: boolean };

export type ProEventStatus = "UPCOMING" | "LIVE" | "ENDED";
export type BoutWinner = "RED" | "BLUE" | "DRAW";
export type BoutMethod = "DECISION" | "SUBMISSION" | "KO" | "TKO" | "DRAW";
export type BoutResult = { winner: BoutWinner; method: BoutMethod };

/** One bout of a fight card, in card order (1 = first bout of the night). */
export type ProBout = {
  id: string;
  order: number;
  redId: string;
  blueId: string;
  redName: string;
  blueName: string;
  division: string;
  mainEvent: boolean;
  result: BoutResult | null;
};

export type ProEvent = {
  id: string;
  name: string;
  leagueId: string;
  leagueName: string;
  /** "YYYY-MM-DDTHH:mm" */
  start: string;
  venue: string;
  status: ProEventStatus;
  bouts: ProBout[];
};
export type ProEventInput = { name: string; leagueId: string; start: string; venue: string; status: ProEventStatus };

/** `win/loss/draw`: professional record including results recorded on fight cards. */
export type ProFighter = {
  id: string;
  name: string;
  nickname: string | null;
  division: string;
  unit: string;
  corner: "red" | "blue";
  rank: number | null;
  win: number;
  loss: number;
  draw: number;
  active: boolean;
};
export type ProFighterInput = { name: string; nickname: string | null; division: string; unit: string; corner: "red" | "blue"; rank: number | null; win: number; loss: number; draw: number; active: boolean };

/** `move`: places gained (+) or lost (−) at the last recalculation. */
export type RankRow = { id: string; fighterId: string | null; name: string; unit: string; points: number; move: number };
export type RankTable = { id: string; label: string; updated: string; publishedAt: string | null; rows: RankRow[] };
export type PointRules = { rules: [label: string, points: string][]; factorNote: string };

const enc = encodeURIComponent;

export const listLeagues = () => competition.get<League[]>("/pro/leagues");
export const saveLeague = (id: string | null, input: LeagueInput) => (id ? competition.patch(`/pro/leagues/${enc(id)}`, input) : competition.post("/pro/leagues", input));
/** Refused while PRO events still belong to the league. */
export const deleteLeague = (id: string) => competition.del(`/pro/leagues/${enc(id)}`);

export const listProEvents = () => competition.get<ProEvent[]>("/pro/events");
export const saveProEvent = (id: string | null, input: ProEventInput) => (id ? competition.patch(`/pro/events/${enc(id)}`, input) : competition.post("/pro/events", input));
export const deleteProEvent = (id: string) => competition.del(`/pro/events/${enc(id)}`);
export const addBout = (eventId: string, input: { redId: string; blueId: string; mainEvent: boolean }) => competition.post(`/pro/events/${enc(eventId)}/bouts`, input);
export const deleteBout = (eventId: string, boutId: string) => competition.del(`/pro/events/${enc(eventId)}/bouts/${enc(boutId)}`);
export const moveBout = (eventId: string, boutId: string, dir: -1 | 1) => competition.post(`/pro/events/${enc(eventId)}/bouts/${enc(boutId)}/move`, { dir });
/** `null` clears the result. Fighter records follow the recorded results. */
export const setBoutResult = (eventId: string, boutId: string, result: BoutResult | null) => competition.put(`/pro/events/${enc(eventId)}/bouts/${enc(boutId)}/result`, { result });

export const listFighters = () => competition.get<ProFighter[]>("/pro/fighters");
export const saveFighter = (id: string | null, input: ProFighterInput) => (id ? competition.patch(`/pro/fighters/${enc(id)}`, input) : competition.post("/pro/fighters", input));
/** Refused while the fighter is on a fight card. */
export const deleteFighter = (id: string) => competition.del(`/pro/fighters/${enc(id)}`);

export const listRankings = () => competition.get<RankTable[]>("/pro/rankings");
export const getPointRules = () => competition.get<PointRules>("/pro/point-rules");
/** Adds points of fight-card results not counted yet, re-sorts and records the moves. Returns how many bouts were counted. */
export const recalculateRanking = (id: string) => competition.post<{ counted: number }>(`/pro/rankings/${enc(id)}/recalculate`);
export const publishRanking = (id: string, published: boolean) => competition.post(`/pro/rankings/${enc(id)}/publish`, { published });
export const setRankPoints = (id: string, rowId: string, points: number) => competition.patch(`/pro/rankings/${enc(id)}/rows/${enc(rowId)}`, { points });
export const addRankRow = (id: string, fighterId: string) => competition.post(`/pro/rankings/${enc(id)}/rows`, { fighterId });
export const removeRankRow = (id: string, rowId: string) => competition.del(`/pro/rankings/${enc(id)}/rows/${enc(rowId)}`);
