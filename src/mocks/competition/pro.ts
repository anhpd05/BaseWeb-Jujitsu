import type { BoutResult, IFighterWire, ILeagueWire, IProEventWire, IRankTableWire, LeagueKind, ProEventStatus } from "@/api/competition/pro";
import { NOW } from "@/lib/clock";
import { HttpError, route } from "../http";

// competition · nhánh PRO (mock, cùng hợp đồng /admin/pro của BE: id số, snake_case).
// Thành tích võ sĩ = thành tích gốc + kết quả đã ghi trên thẻ đấu.
// Điểm xếp hạng = điểm đã lưu + điểm các trận "Tính lại điểm" đã cộng.

type StoredLeague = { id: number; name: string; kind: LeagueKind; season: string; active: boolean; archivedEvents: number };
type StoredBout = { id: number; redId: number; blueId: number; mainEvent: boolean; result: BoutResult | null };
type StoredEvent = { id: number; name: string; leagueId: number; start: string; venue: string; status: ProEventStatus; bouts: StoredBout[] };
type StoredFighter = { id: number; name: string; nickname: string | null; division: string; unit: string; corner: "RED" | "BLUE"; rank: number | null; active: boolean; baseWin: number; baseLoss: number; baseDraw: number };
type StoredRow = { id: number; fighterId: number | null; name: string; unit: string; points: number; move: number };
type StoredTable = { id: number; code: string; label: string; updated: string; publishedAt: string | null; rows: StoredRow[]; countedBouts: number[] };
type Body = Record<string, unknown>;

const POINTS = { win: 40, submissionBonus: 20 };
const RULES: [string, string][] = [
  ["Vô địch", "400"],
  ["Á quân", "280"],
  ["Hạng 3", "180"],
  ["Thắng mỗi trận", String(POINTS.win)],
  ["Thắng khóa siết", `+${POINTS.submissionBonus}`],
];

let db: { leagues: StoredLeague[]; events: StoredEvent[]; fighters: StoredFighter[]; rankings: StoredTable[]; seq: number } | null = null;

function seed() {
  const L = (id: number, name: string, kind: LeagueKind, archivedEvents: number, season: string, active: boolean): StoredLeague => ({ id, name, kind, archivedEvents, season, active });
  const F = (id: number, name: string, nickname: string | null, division: string, unit: string, rank: number | null, corner: "RED" | "BLUE", w: number, l: number, d: number): StoredFighter => ({
    id,
    name,
    nickname,
    division,
    unit,
    rank,
    corner,
    active: true,
    baseWin: w,
    baseLoss: l,
    baseDraw: d,
  });
  const B = (id: number, redId: number, blueId: number, mainEvent = false, result: BoutResult | null = null): StoredBout => ({ id, redId, blueId, mainEvent, result });
  let rowSeq = 0;
  const R = (rows: [string, string, number, number | null][]) => rows.map(([name, unit, points, fighterId]) => ({ id: ++rowSeq, fighterId, name, unit, points, move: 0 }));
  return {
    seq: 1000,
    leagues: [
      L(1, "VIMMA Pro League", "PRO_EVENT", 9, "Mùa 2026", true),
      L(2, "Giải phong trào mở rộng", "PRO_ROAD", 2, "Mùa 2026", true),
      L(3, "Giải Vô địch Jujitsu Quốc gia", "AMATEUR_MULTI", 6, "2026", true),
      L(4, "Giải Trẻ Jujitsu Toàn quốc", "AMATEUR_MULTI", 4, "2026", true),
      L(5, "Cúp CLB Jujitsu Miền Bắc", "AMATEUR_REGION", 3, "2026", false),
    ],
    fighters: [
      F(1, "Trần Văn Nam", "The Python", "66kg", "HCM", 1, "RED", 12, 2, 0),
      F(2, "Huỳnh Trường Giang", "Bão", "60kg", "HN", 1, "BLUE", 9, 1, 0),
      F(3, "Nguyễn Nhật Quang", "Hổ Huế", "62kg", "HUE", 2, "RED", 11, 3, 1),
      F(4, "Ngô Bảo Ngọc", "Ngọc", "Nữ 63kg", "HN", 1, "BLUE", 8, 1, 0),
      F(5, "Phạm Quốc Bảo", "Bảo Bối", "66kg", "HN", 3, "RED", 7, 3, 0),
      F(6, "Phan Văn Lực", "Lực sĩ", "62kg", "HN", 1, "BLUE", 14, 5, 0),
      F(7, "Lê Quang Huy", null, "66kg", "HP", 6, "RED", 5, 4, 0),
      F(8, "Phạm Yến Nhi", "Nhí", "Nữ 52kg", "HN", 1, "BLUE", 6, 0, 0),
      F(9, "Đặng Minh Trí", null, "66kg", "HN", 2, "BLUE", 9, 2, 0),
      F(10, "Ngô Mai Hoa", null, "Nữ 63kg", "HN", 2, "RED", 6, 2, 0),
    ],
    events: [
      { id: 12, name: "VIMMA Fight Night 12", leagueId: 1, start: "2026-12-05T19:00", venue: "NTĐ Quần Ngựa", status: "UPCOMING", bouts: [B(121, 7, 5), B(122, 10, 4), B(123, 1, 9, true)] },
      { id: 3, name: "Road to VIMMA Đà Nẵng", leagueId: 2, start: "2026-11-29T18:00", venue: "Cung Tiên Sơn", status: "UPCOMING", bouts: [B(31, 3, 6, true)] },
      {
        id: 11,
        name: "VIMMA Fight Night 11",
        leagueId: 1,
        start: "2026-09-13T19:00",
        venue: "NTĐ Phú Thọ",
        status: "ENDED",
        bouts: [B(111, 8, 4, false, { winner: "RED", method: "DECISION" }), B(112, 1, 5, true, { winner: "RED", method: "SUBMISSION" })],
      },
      { id: 10, name: "VIMMA Fight Night 10", leagueId: 1, start: "2026-06-21T19:00", venue: "NTĐ Quần Ngựa", status: "ENDED", bouts: [] },
    ] as StoredEvent[],
    rankings: [
      { id: 1, code: "NWM60", label: "Ne-Waza Nam 60kg", updated: "15/11", publishedAt: "2026-11-15T08:00", countedBouts: [], rows: R([["Huỳnh Trường Giang", "HN", 1720, 2], ["Đinh Quốc Trung", "HN", 1560, null], ["Lý Minh Đức", "ĐN", 1340, null], ["Dương Trường Giang", "CT", 1100, null]]) },
      {
        id: 2,
        code: "NWM66",
        label: "Ne-Waza Nam 66kg",
        updated: "15/11",
        publishedAt: "2026-11-15T08:00",
        countedBouts: [112],
        rows: R([["Trần Văn Nam", "HCM", 1840, 1], ["Đặng Minh Trí", "HN", 1625, 9], ["Phạm Quốc Bảo", "HN", 1590, 5], ["Lê Quang Huy", "HP", 1310, 7], ["Vũ Đình Khôi", "NA", 1205, null], ["Mai Xuân Phúc", "HUE", 1180, null], ["Ngô Thành Đạt", "ĐN", 990, null], ["Cao Văn Hậu", "CT", 870, null]]),
      },
      { id: 3, code: "FTM62", label: "Fighting Nam 62kg", updated: "14/11", publishedAt: null, countedBouts: [], rows: R([["Phan Văn Lực", "HN", 1910, 6], ["Nguyễn Nhật Quang", "HUE", 1770, 3], ["Hà Minh Tuấn", "CT", 1420, null]]) },
      { id: 4, code: "NWF52", label: "Ne-Waza Nữ 52kg", updated: "15/11", publishedAt: "2026-11-15T08:00", countedBouts: [111], rows: R([["Phạm Yến Nhi", "HN", 1650, 8], ["Trần Phương Thảo", "HP", 1380, null], ["Lý Thùy Dung", "HN", 1210, null]]) },
      { id: 5, code: "NWF63", label: "Ne-Waza Nữ 63kg", updated: "15/11", publishedAt: null, countedBouts: [111], rows: R([["Ngô Bảo Ngọc", "HN", 1590, 4], ["Ngô Mai Hoa", "HN", 1450, 10], ["Hồ Phương Thảo", "ĐN", 1120, null]]) },
    ] as StoredTable[],
  };
}

const store = () => (db ??= seed());
const nextId = () => ++store().seq;
const today = () => `${NOW.slice(8, 10)}/${NOW.slice(5, 7)}`;
const must = <T>(x: T | undefined, what: string, code: string): T => {
  if (!x) throw new HttpError(`Không tìm thấy ${what}.`, 404, code);
  return x;
};
const text = (v: unknown, what: string) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) throw new HttpError(`Nhập ${what}.`);
  return s;
};
const num = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
const allBouts = () => store().events.flatMap((e) => e.bouts);

// ---------- dạng trả ra (giống BE)
const fighterWire = (f: StoredFighter): IFighterWire => {
  let win = f.baseWin, loss = f.baseLoss, draw = f.baseDraw;
  for (const b of allBouts()) {
    if (!b.result || (b.redId !== f.id && b.blueId !== f.id)) continue;
    if (b.result.winner === "DRAW") draw++;
    else if ((b.result.winner === "RED") === (b.redId === f.id)) win++;
    else loss++;
  }
  return { id: f.id, full_name: f.name, nickname: f.nickname, division: f.division, unit: f.unit, corner: f.corner, rank: f.rank, win, loss, draw, is_active: f.active };
};
const fighter = (id: number) => store().fighters.find((f) => f.id === id);
const eventWire = (e: StoredEvent): IProEventWire => ({
  id: e.id,
  name: e.name,
  league_id: e.leagueId,
  league_name: store().leagues.find((l) => l.id === e.leagueId)?.name ?? "—",
  start: e.start,
  venue: e.venue,
  status: e.status,
  bouts: e.bouts.map((b, i) => ({
    id: b.id,
    order: i + 1,
    red_fighter_id: b.redId,
    blue_fighter_id: b.blueId,
    red_name: fighter(b.redId)?.name ?? "(đã xóa)",
    blue_name: fighter(b.blueId)?.name ?? "(đã xóa)",
    division: fighter(b.redId)?.division ?? "—",
    main_event: b.mainEvent,
    result: b.result,
  })),
});
const leagueWire = (l: StoredLeague): ILeagueWire => ({ id: l.id, name: l.name, kind: l.kind, season: l.season, is_active: l.active, events: l.archivedEvents + store().events.filter((e) => e.leagueId === l.id).length });
const tableWire = (t: StoredTable): IRankTableWire => ({
  id: t.id,
  code: t.code,
  label: t.label,
  updated: t.updated,
  published_at: t.publishedAt,
  rows: t.rows.map((r) => ({ id: r.id, fighter_id: r.fighterId, name: r.name, unit: r.unit, points: r.points, move: r.move })),
});

// ---------- leagues
function saveLeague(id: number | null, b: Body) {
  const v = { name: text(b.name, "tên hệ thống"), kind: b.kind as LeagueKind, season: text(b.season, "mùa giải"), active: !!b.is_active };
  if (id) return void Object.assign(must(store().leagues.find((l) => l.id === id), "hệ thống giải", "PRO_LEAGUE_NOT_FOUND"), v);
  const league = { id: nextId(), archivedEvents: 0, ...v };
  store().leagues.push(league);
  return { id: league.id };
}
function deleteLeague(id: number) {
  const n = store().events.filter((e) => e.leagueId === id).length;
  if (n) throw new HttpError(`Hệ thống còn ${n} event PRO — chuyển hoặc xóa các event trước.`, 409, "LEAGUE_IN_USE");
  store().leagues = store().leagues.filter((l) => l.id !== id);
}

// ---------- events + thẻ đấu
const proEvent = (id: number) => must(store().events.find((e) => e.id === id), "event", "PRO_EVENT_NOT_FOUND");
function saveEvent(id: number | null, b: Body) {
  const leagueId = Number(b.league_id);
  must(store().leagues.find((l) => l.id === leagueId), "hệ thống giải", "PRO_LEAGUE_NOT_FOUND");
  const start = typeof b.start === "string" ? b.start : "";
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(start)) throw new HttpError("Nhập thời gian bắt đầu.");
  const v = { name: text(b.name, "tên event"), leagueId, start, venue: text(b.venue, "địa điểm"), status: b.status as ProEventStatus };
  if (id) return void Object.assign(proEvent(id), v);
  const event = { id: nextId(), bouts: [], ...v };
  store().events.unshift(event);
  return { id: event.id };
}
function deleteEvent(id: number) {
  const e = proEvent(id);
  if (e.bouts.some((b) => b.result)) throw new HttpError("Event đã có kết quả trận — không xóa được. Đặt trạng thái Đã kết thúc.", 409, "EVENT_HAS_RESULTS");
  store().events = store().events.filter((x) => x.id !== id);
}
function addBout(eventId: number, b: Body) {
  const e = proEvent(eventId);
  const redId = Number(b.red_fighter_id), blueId = Number(b.blue_fighter_id), mainEvent = !!b.main_event;
  if (e.status === "ENDED") throw new HttpError("Event đã kết thúc — không thêm trận.", 409, "EVENT_ENDED");
  if (!redId || !blueId || redId === blueId) throw new HttpError("Chọn hai võ sĩ khác nhau.", 400, "SAME_FIGHTER");
  must(fighter(redId), "võ sĩ góc đỏ", "PRO_FIGHTER_NOT_FOUND");
  must(fighter(blueId), "võ sĩ góc xanh", "PRO_FIGHTER_NOT_FOUND");
  const busy = e.bouts.find((x) => [x.redId, x.blueId].some((id) => id === redId || id === blueId));
  if (busy) throw new HttpError("Một võ sĩ đã có trận khác trong event này.", 409, "FIGHTER_ALREADY_ON_CARD");
  if (mainEvent) e.bouts.forEach((x) => (x.mainEvent = false));
  // main event luôn khép thẻ đấu
  const added = { id: nextId(), redId, blueId, mainEvent, result: null };
  const mainIdx = e.bouts.findIndex((x) => x.mainEvent);
  if (!mainEvent && mainIdx >= 0) e.bouts.splice(mainIdx, 0, added);
  else e.bouts.push(added);
}
const bout = (e: StoredEvent, id: number) => must(e.bouts.find((b) => b.id === id), "trận", "PRO_BOUT_NOT_FOUND");
function deleteBout(eventId: number, boutId: number) {
  const e = proEvent(eventId);
  if (bout(e, boutId).result) throw new HttpError("Trận đã có kết quả — xóa kết quả trước.", 409, "BOUT_HAS_RESULT");
  e.bouts = e.bouts.filter((b) => b.id !== boutId);
}
function moveBout(eventId: number, boutId: number, dir: number) {
  const e = proEvent(eventId);
  const i = e.bouts.findIndex((b) => b.id === boutId);
  const j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= e.bouts.length) return;
  [e.bouts[i], e.bouts[j]] = [e.bouts[j], e.bouts[i]];
}
function setResult(eventId: number, boutId: number, b: Body) {
  const target = bout(proEvent(eventId), boutId);
  const result = b.winner && b.method ? ({ winner: b.winner, method: b.method } as BoutResult) : null;
  if (result && (result.winner === "DRAW") !== (result.method === "DRAW")) throw new HttpError("Kết quả hòa phải đi với hình thức Hòa.", 400, "DRAW_MISMATCH");
  if (!result && store().rankings.some((t) => t.countedBouts.includes(boutId))) throw new HttpError("Kết quả đã được tính vào bảng xếp hạng — không xóa được.", 409, "RESULT_COUNTED");
  target.result = result;
}

// ---------- võ sĩ
function saveFighter(id: number | null, b: Body) {
  const base = {
    name: text(b.full_name, "họ tên"),
    nickname: typeof b.nickname === "string" && b.nickname.trim() ? b.nickname.trim() : null,
    division: text(b.division, "hạng cân"),
    unit: text(b.unit, "đơn vị"),
    corner: b.corner === "BLUE" ? ("BLUE" as const) : ("RED" as const),
    rank: b.rank ? num(b.rank) || null : null,
    active: !!b.is_active,
  };
  if (id) {
    const f = must(fighter(id), "võ sĩ", "PRO_FIGHTER_NOT_FOUND");
    // Form sửa thành tích tổng: giữ phần từ thẻ đấu, phần còn lại lưu làm thành tích gốc.
    const now = fighterWire(f);
    const next = { baseWin: f.baseWin + num(b.win) - now.win, baseLoss: f.baseLoss + num(b.loss) - now.loss, baseDraw: f.baseDraw + num(b.draw) - now.draw };
    if (next.baseWin < 0 || next.baseLoss < 0 || next.baseDraw < 0) throw new HttpError("Thành tích không được thấp hơn số trận đã ghi trên thẻ đấu.", 400, "RECORD_BELOW_CARD");
    return void Object.assign(f, base, next);
  }
  const created = { id: nextId(), ...base, baseWin: num(b.win), baseLoss: num(b.loss), baseDraw: num(b.draw) };
  store().fighters.push(created);
  return { id: created.id };
}
function deleteFighter(id: number) {
  if (allBouts().some((b) => b.redId === id || b.blueId === id)) throw new HttpError("Võ sĩ đang có trên thẻ đấu — gỡ khỏi các trận trước.", 409, "FIGHTER_IN_USE");
  store().fighters = store().fighters.filter((f) => f.id !== id);
  store().rankings.forEach((t) => t.rows.forEach((r) => r.fighterId === id && (r.fighterId = null)));
}

// ---------- bảng xếp hạng
const table = (id: number) => must(store().rankings.find((t) => t.id === id), "bảng xếp hạng", "PRO_RANK_TABLE_NOT_FOUND");
function createTable(b: Body) {
  const code = text(b.code, "mã bảng").toUpperCase();
  if (store().rankings.some((t) => t.code === code)) throw new HttpError("Mã bảng đã có, chọn mã khác.", 409, "RANK_TABLE_CODE_EXISTS");
  const created = { id: nextId(), code, label: text(b.label, "tên bảng"), updated: "—", publishedAt: null, rows: [], countedBouts: [] };
  store().rankings.push(created);
  return { id: created.id };
}
function recalculate(id: number) {
  const t = table(id);
  const before = t.rows.map((r) => r.id);
  let counted = 0;
  for (const b of allBouts()) {
    if (!b.result || b.result.winner === "DRAW" || t.countedBouts.includes(b.id)) continue;
    const winnerId = b.result.winner === "RED" ? b.redId : b.blueId;
    const row = t.rows.find((r) => r.fighterId === winnerId);
    if (!t.rows.some((r) => r.fighterId === b.redId || r.fighterId === b.blueId)) continue;
    if (row) row.points += POINTS.win + (b.result.method === "SUBMISSION" ? POINTS.submissionBonus : 0);
    t.countedBouts.push(b.id);
    counted++;
  }
  t.rows.sort((a, b) => b.points - a.points);
  t.rows.forEach((r, i) => (r.move = before.indexOf(r.id) - i));
  t.updated = today();
  return { counted };
}
function setPoints(id: number, rowId: number, points: unknown) {
  const p = Math.floor(Number(points));
  if (!Number.isFinite(p) || p < 0) throw new HttpError("Điểm phải là số không âm.");
  const t = table(id);
  must(t.rows.find((r) => r.id === rowId), "dòng xếp hạng", "PRO_RANK_ROW_NOT_FOUND").points = p;
  t.updated = today();
}
function addRow(id: number, fighterId: number) {
  const t = table(id);
  const f = must(fighter(fighterId), "võ sĩ", "PRO_FIGHTER_NOT_FOUND");
  if (t.rows.some((r) => r.fighterId === fighterId)) throw new HttpError(`${f.name} đã có trong bảng.`, 409, "ROW_EXISTS");
  t.rows.push({ id: nextId(), fighterId, name: f.name, unit: f.unit, points: 0, move: 0 });
}
function removeRow(id: number, rowId: number) {
  const t = table(id);
  t.rows = t.rows.filter((r) => r.id !== rowId);
}

const id = (v: string) => Number(v);

export const proRoutes = [
  route("GET /admin/pro/leagues", () => store().leagues.map(leagueWire)),
  route("POST /admin/pro/leagues", ({ body }) => saveLeague(null, body)),
  route("PATCH /admin/pro/leagues/:id", ({ params, body }) => saveLeague(id(params.id), body)),
  route("DELETE /admin/pro/leagues/:id", ({ params }) => deleteLeague(id(params.id))),

  route("GET /admin/pro/events", () => store().events.map(eventWire)),
  route("POST /admin/pro/events", ({ body }) => saveEvent(null, body)),
  route("PATCH /admin/pro/events/:id", ({ params, body }) => saveEvent(id(params.id), body)),
  route("DELETE /admin/pro/events/:id", ({ params }) => deleteEvent(id(params.id))),
  route("POST /admin/pro/events/:id/bouts", ({ params, body }) => addBout(id(params.id), body)),
  route("DELETE /admin/pro/events/:id/bouts/:boutId", ({ params }) => deleteBout(id(params.id), id(params.boutId))),
  route("POST /admin/pro/events/:id/bouts/:boutId/move", ({ params, body }) => moveBout(id(params.id), id(params.boutId), body.dir)),
  route("PUT /admin/pro/events/:id/bouts/:boutId/result", ({ params, body }) => setResult(id(params.id), id(params.boutId), body)),

  route("GET /admin/pro/fighters", () => store().fighters.map(fighterWire)),
  route("POST /admin/pro/fighters", ({ body }) => saveFighter(null, body)),
  route("PATCH /admin/pro/fighters/:id", ({ params, body }) => saveFighter(id(params.id), body)),
  route("DELETE /admin/pro/fighters/:id", ({ params }) => deleteFighter(id(params.id))),

  route("GET /admin/pro/rankings", () => store().rankings.map(tableWire)),
  route("POST /admin/pro/rankings", ({ body }) => createTable(body)),
  route("GET /admin/pro/point-rules", () => ({ rules: RULES, factor_note: "Hệ số giải: Quốc gia ×1,0 · Khu vực ×0,6 · Phong trào ×0,3" })),
  route("POST /admin/pro/rankings/:id/recalculate", ({ params }) => recalculate(id(params.id))),
  route("POST /admin/pro/rankings/:id/publish", ({ params, body }) => void (table(id(params.id)).publishedAt = body.published ? NOW : null)),
  route("PATCH /admin/pro/rankings/:id/rows/:rowId", ({ params, body }) => setPoints(id(params.id), id(params.rowId), body.points)),
  route("POST /admin/pro/rankings/:id/rows", ({ params, body }) => addRow(id(params.id), Number(body.fighter_id))),
  route("DELETE /admin/pro/rankings/:id/rows/:rowId", ({ params }) => removeRow(id(params.id), id(params.rowId))),
];
