// competition · nhánh PRO: hệ thống giải (league), event PRO đơn ngày và thẻ đấu, võ sĩ PRO, bảng xếp hạng.
// Event PRO không dùng lịch nhiều ngày/sàn của giải phong trào: thẻ đấu là danh sách trận xếp theo thứ tự.
// BE: /api/competition/admin/pro/... (snake_case, id số); màn hình dùng id chuỗi nên đổi ở đây.
import { competition } from "@/lib/http";

export type LeagueKind = "PRO_EVENT" | "PRO_ROAD" | "AMATEUR_MULTI" | "AMATEUR_REGION";

/** `events`: giải/event đã tổ chức trong hệ thống (lịch sử + event PRO đang có). */
export type League = { id: string; name: string; kind: LeagueKind; season: string; active: boolean; events: number };
export type LeagueInput = { name: string; kind: LeagueKind; season: string; active: boolean };

export type ProEventStatus = "UPCOMING" | "LIVE" | "ENDED";
export type BoutWinner = "RED" | "BLUE" | "DRAW";
export type BoutMethod = "DECISION" | "SUBMISSION" | "KO" | "TKO" | "DRAW";
export type BoutResult = { winner: BoutWinner; method: BoutMethod };

/** Một trận của thẻ đấu theo thứ tự (1 = trận mở màn). */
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
  /** "YYYY-MM-DDTHH:mm" giờ VN */
  start: string;
  venue: string;
  /** URL poster (Cloudinary); null = chưa có ảnh. */
  posterUrl: string | null;
  status: ProEventStatus;
  bouts: ProBout[];
};
export type ProEventInput = { name: string; leagueId: string; start: string; venue: string; posterUrl: string | null; status: ProEventStatus };

/** `win/loss/draw`: thành tích tổng, gồm cả kết quả đã ghi trên thẻ đấu. */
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
  /** URL ảnh võ sĩ (Cloudinary); null = chưa có ảnh. */
  photoUrl: string | null;
};
export type ProFighterInput = Omit<ProFighter, "id">;

/** `move`: số bậc tăng (+) hoặc giảm (−) ở lần tính lại gần nhất. */
export type RankRow = { id: string; fighterId: string | null; name: string; unit: string; points: number; move: number };
export type RankTable = { id: string; code: string; label: string; updated: string; publishedAt: string | null; rows: RankRow[] };
export type PointRules = { rules: [label: string, points: string][]; factorNote: string };

// ---------- dạng dữ liệu trên dây (BE và mock cùng trả)

/** League như BE trả. */
export interface ILeagueWire { id: number; name: string; kind: LeagueKind; season: string; is_active: boolean; events: number }
/** Trận như BE trả. */
export interface IBoutWire { id: number; order: number; red_fighter_id: number; blue_fighter_id: number; red_name: string; blue_name: string; division: string; main_event: boolean; result: BoutResult | null }
/** Event PRO như BE trả. */
export interface IProEventWire { id: number; name: string; league_id: number; league_name: string; start: string; venue: string; poster_url?: string | null; status: ProEventStatus; bouts: IBoutWire[] }
/** Võ sĩ PRO như BE trả. */
export interface IFighterWire { id: number; full_name: string; nickname: string | null; division: string; unit: string; corner: "RED" | "BLUE"; rank: number | null; win: number; loss: number; draw: number; is_active: boolean; photo_url?: string | null }
/** Bảng xếp hạng như BE trả. */
export interface IRankTableWire { id: number; code: string; label: string; updated: string; published_at: string | null; rows: { id: number; fighter_id: number | null; name: string; unit: string; points: number; move: number }[] }

const enc = encodeURIComponent;
const ref = (id: number | null) => (id === null ? null : String(id));

const toLeague = (w: ILeagueWire): League => ({ id: String(w.id), name: w.name, kind: w.kind, season: w.season, active: w.is_active, events: w.events });
const toEvent = (w: IProEventWire): ProEvent => ({
  id: String(w.id),
  name: w.name,
  leagueId: String(w.league_id),
  leagueName: w.league_name,
  start: w.start,
  venue: w.venue,
  posterUrl: w.poster_url ?? null,
  status: w.status,
  bouts: w.bouts.map((b) => ({ id: String(b.id), order: b.order, redId: String(b.red_fighter_id), blueId: String(b.blue_fighter_id), redName: b.red_name, blueName: b.blue_name, division: b.division, mainEvent: b.main_event, result: b.result })),
});
const toFighter = (w: IFighterWire): ProFighter => ({
  id: String(w.id),
  name: w.full_name,
  nickname: w.nickname,
  division: w.division,
  unit: w.unit,
  corner: w.corner === "BLUE" ? "blue" : "red",
  rank: w.rank,
  win: w.win,
  loss: w.loss,
  draw: w.draw,
  active: w.is_active,
  photoUrl: w.photo_url ?? null,
});
const toTable = (w: IRankTableWire): RankTable => ({
  id: String(w.id),
  code: w.code,
  label: w.label,
  updated: w.updated,
  publishedAt: w.published_at,
  rows: w.rows.map((r) => ({ id: String(r.id), fighterId: ref(r.fighter_id), name: r.name, unit: r.unit, points: r.points, move: r.move })),
});

const leagueBody = (v: LeagueInput) => ({ name: v.name, kind: v.kind, season: v.season, is_active: v.active });
const eventBody = (v: ProEventInput) => ({ name: v.name, league_id: Number(v.leagueId), start: v.start, venue: v.venue, poster_url: v.posterUrl, status: v.status });
const fighterBody = (v: ProFighterInput) => ({
  full_name: v.name,
  nickname: v.nickname,
  division: v.division,
  unit: v.unit,
  corner: v.corner === "blue" ? "BLUE" : "RED",
  rank: v.rank,
  win: v.win,
  loss: v.loss,
  draw: v.draw,
  is_active: v.active,
  photo_url: v.photoUrl,
});

const P = "/admin/pro";

// Danh sách league kèm số event; thêm/sửa gửi đủ trường; xóa bị từ chối (409 LEAGUE_IN_USE) khi còn event PRO.
export const listLeagues = async () => (await competition.get<ILeagueWire[]>(`${P}/leagues`)).map(toLeague);
export const saveLeague = (id: string | null, input: LeagueInput) => (id ? competition.patch(`${P}/leagues/${enc(id)}`, leagueBody(input)) : competition.post(`${P}/leagues`, leagueBody(input)));
export const deleteLeague = (id: string) => competition.del(`${P}/leagues/${enc(id)}`);

// Event PRO và thẻ đấu; thành tích võ sĩ tự đổi theo kết quả ghi trên thẻ.
export const listProEvents = async () => (await competition.get<IProEventWire[]>(`${P}/events`)).map(toEvent);
export const saveProEvent = (id: string | null, input: ProEventInput) => (id ? competition.patch(`${P}/events/${enc(id)}`, eventBody(input)) : competition.post(`${P}/events`, eventBody(input)));
export const deleteProEvent = (id: string) => competition.del(`${P}/events/${enc(id)}`);
export const addBout = (eventId: string, input: { redId: string; blueId: string; mainEvent: boolean }) =>
  competition.post(`${P}/events/${enc(eventId)}/bouts`, { red_fighter_id: Number(input.redId), blue_fighter_id: Number(input.blueId), main_event: input.mainEvent });
export const deleteBout = (eventId: string, boutId: string) => competition.del(`${P}/events/${enc(eventId)}/bouts/${enc(boutId)}`);
export const moveBout = (eventId: string, boutId: string, dir: -1 | 1) => competition.post(`${P}/events/${enc(eventId)}/bouts/${enc(boutId)}/move`, { dir });
/** `null` xóa kết quả. */
export const setBoutResult = (eventId: string, boutId: string, result: BoutResult | null) =>
  competition.put(`${P}/events/${enc(eventId)}/bouts/${enc(boutId)}/result`, { winner: result?.winner ?? null, method: result?.method ?? null });

// Võ sĩ PRO; xóa bị từ chối (409 FIGHTER_IN_USE) khi võ sĩ đang có trên thẻ đấu.
export const listFighters = async () => (await competition.get<IFighterWire[]>(`${P}/fighters`)).map(toFighter);
export const saveFighter = (id: string | null, input: ProFighterInput) => (id ? competition.patch(`${P}/fighters/${enc(id)}`, fighterBody(input)) : competition.post(`${P}/fighters`, fighterBody(input)));
export const deleteFighter = (id: string) => competition.del(`${P}/fighters/${enc(id)}`);

// Bảng xếp hạng: tạo bảng, tính lại điểm từ kết quả thẻ đấu chưa tính (trả số trận vừa tính), công khai, sửa dòng.
export const listRankings = async () => (await competition.get<IRankTableWire[]>(`${P}/rankings`)).map(toTable);
export const createRanking = (input: { code: string; label: string }) => competition.post<{ id: number }>(`${P}/rankings`, input);
export const getPointRules = async (): Promise<PointRules> => {
  const w = await competition.get<{ rules: [string, string][]; factor_note: string }>(`${P}/point-rules`);
  return { rules: w.rules, factorNote: w.factor_note };
};
export const recalculateRanking = (id: string) => competition.post<{ counted: number }>(`${P}/rankings/${enc(id)}/recalculate`);
export const publishRanking = (id: string, published: boolean) => competition.post(`${P}/rankings/${enc(id)}/publish`, { published });
export const setRankPoints = (id: string, rowId: string, points: number) => competition.patch(`${P}/rankings/${enc(id)}/rows/${enc(rowId)}`, { points });
export const addRankRow = (id: string, fighterId: string) => competition.post(`${P}/rankings/${enc(id)}/rows`, { fighter_id: Number(fighterId) });
export const removeRankRow = (id: string, rowId: string) => competition.del(`${P}/rankings/${enc(id)}/rows/${enc(rowId)}`);
