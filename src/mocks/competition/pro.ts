import type {
  BoutResult,
  League,
  LeagueInput,
  ProBout,
  ProEvent,
  ProEventInput,
  ProFighter,
  ProFighterInput,
  RankTable,
} from "@/api/competition/pro";
import { NOW } from "@/lib/clock";
import { HttpError, route } from "../http";

// competition · nhánh PRO (mock): league, event PRO + thẻ đấu, võ sĩ PRO, bảng xếp hạng.
// Fighter records = base record (before this system) + results recorded on fight cards.
// Ranking points = stored points + bonus of fight-card results counted by "Tính lại điểm".

type StoredLeague = Omit<League, "events"> & { archivedEvents: number };
type StoredBout = Omit<ProBout, "redName" | "blueName" | "division" | "order">;
type StoredEvent = Omit<ProEvent, "leagueName" | "bouts"> & { bouts: StoredBout[] };
type StoredFighter = Omit<ProFighter, "win" | "loss" | "draw"> & { baseWin: number; baseLoss: number; baseDraw: number };
type StoredTable = RankTable & { countedBouts: string[] };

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
  const L = (id: string, name: string, kind: League["kind"], archivedEvents: number, season: string, active: boolean): StoredLeague => ({ id, name, kind, archivedEvents, season, active });
  const F = (id: string, name: string, nickname: string | null, division: string, unit: string, rank: number | null, corner: "red" | "blue", w: number, l: number, d: number): StoredFighter => ({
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
  const B = (id: string, redId: string, blueId: string, mainEvent = false, result: BoutResult | null = null): StoredBout => ({ id, redId, blueId, mainEvent, result });
  const R = (rows: [string, string, number, string | null][]) => rows.map(([name, unit, points, fighterId], i) => ({ id: `R${i + 1}`, fighterId, name, unit, points, move: 0 }));
  return {
    seq: 100,
    leagues: [
      L("L1", "VIMMA Pro League", "PRO_EVENT", 9, "Mùa 2026", true),
      L("L2", "Giải phong trào mở rộng", "PRO_ROAD", 2, "Mùa 2026", true),
      L("L3", "Giải Vô địch Jujitsu Quốc gia", "AMATEUR_MULTI", 6, "2026", true),
      L("L4", "Giải Trẻ Jujitsu Toàn quốc", "AMATEUR_MULTI", 4, "2026", true),
      L("L5", "Cúp CLB Jujitsu Miền Bắc", "AMATEUR_REGION", 3, "2026", false),
    ],
    fighters: [
      F("F1", "Trần Văn Nam", "The Python", "66kg", "HCM", 1, "red", 12, 2, 0),
      F("F2", "Huỳnh Trường Giang", "Bão", "60kg", "HN", 1, "blue", 9, 1, 0),
      F("F3", "Nguyễn Nhật Quang", "Hổ Huế", "62kg", "HUE", 2, "red", 11, 3, 1),
      F("F4", "Ngô Bảo Ngọc", "Ngọc", "Nữ 63kg", "HN", 1, "blue", 8, 1, 0),
      F("F5", "Phạm Quốc Bảo", "Bảo Bối", "66kg", "HN", 3, "red", 7, 3, 0),
      F("F6", "Phan Văn Lực", "Lực sĩ", "62kg", "HN", 1, "blue", 14, 5, 0),
      F("F7", "Lê Quang Huy", null, "66kg", "HP", 6, "red", 5, 4, 0),
      F("F8", "Phạm Yến Nhi", "Nhí", "Nữ 52kg", "HN", 1, "blue", 6, 0, 0),
      F("F9", "Đặng Minh Trí", null, "66kg", "HN", 2, "blue", 9, 2, 0),
      F("F10", "Ngô Mai Hoa", null, "Nữ 63kg", "HN", 2, "red", 6, 2, 0),
    ],
    events: [
      { id: "PE12", name: "VIMMA Fight Night 12", leagueId: "L1", start: "2026-12-05T19:00", venue: "NTĐ Quần Ngựa", status: "UPCOMING", bouts: [B("B121", "F7", "F5"), B("B122", "F10", "F4"), B("B123", "F1", "F9", true)] },
      { id: "PE03", name: "Road to VIMMA Đà Nẵng", leagueId: "L2", start: "2026-11-29T18:00", venue: "Cung Tiên Sơn", status: "UPCOMING", bouts: [B("B031", "F3", "F6", true)] },
      {
        id: "PE11",
        name: "VIMMA Fight Night 11",
        leagueId: "L1",
        start: "2026-09-13T19:00",
        venue: "NTĐ Phú Thọ",
        status: "ENDED",
        bouts: [B("B111", "F8", "F4", false, { winner: "RED", method: "DECISION" }), B("B112", "F1", "F5", true, { winner: "RED", method: "SUBMISSION" })],
      },
      { id: "PE10", name: "VIMMA Fight Night 10", leagueId: "L1", start: "2026-06-21T19:00", venue: "NTĐ Quần Ngựa", status: "ENDED", bouts: [] },
    ] as StoredEvent[],
    rankings: [
      { id: "NWM60", label: "Ne-Waza Nam 60kg", updated: "15/11", publishedAt: "2026-11-15T08:00", countedBouts: [], rows: R([["Huỳnh Trường Giang", "HN", 1720, "F2"], ["Đinh Quốc Trung", "HN", 1560, null], ["Lý Minh Đức", "ĐN", 1340, null], ["Dương Trường Giang", "CT", 1100, null]]) },
      {
        id: "NWM66",
        label: "Ne-Waza Nam 66kg",
        updated: "15/11",
        publishedAt: "2026-11-15T08:00",
        countedBouts: ["B112"],
        rows: R([["Trần Văn Nam", "HCM", 1840, "F1"], ["Đặng Minh Trí", "HN", 1625, "F9"], ["Phạm Quốc Bảo", "HN", 1590, "F5"], ["Lê Quang Huy", "HP", 1310, "F7"], ["Vũ Đình Khôi", "NA", 1205, null], ["Mai Xuân Phúc", "HUE", 1180, null], ["Ngô Thành Đạt", "ĐN", 990, null], ["Cao Văn Hậu", "CT", 870, null]]),
      },
      { id: "FTM62", label: "Fighting Nam 62kg", updated: "14/11", publishedAt: null, countedBouts: [], rows: R([["Phan Văn Lực", "HN", 1910, "F6"], ["Nguyễn Nhật Quang", "HUE", 1770, "F3"], ["Hà Minh Tuấn", "CT", 1420, null]]) },
      { id: "NWF52", label: "Ne-Waza Nữ 52kg", updated: "15/11", publishedAt: "2026-11-15T08:00", countedBouts: ["B111"], rows: R([["Phạm Yến Nhi", "HN", 1650, "F8"], ["Trần Phương Thảo", "HP", 1380, null], ["Lý Thùy Dung", "HN", 1210, null]]) },
      { id: "NWF63", label: "Ne-Waza Nữ 63kg", updated: "15/11", publishedAt: null, countedBouts: ["B111"], rows: R([["Ngô Bảo Ngọc", "HN", 1590, "F4"], ["Ngô Mai Hoa", "HN", 1450, "F10"], ["Hồ Phương Thảo", "ĐN", 1120, null]]) },
    ],
  };
}

const store = () => (db ??= seed());
const nextId = (prefix: string) => `${prefix}${++store().seq}`;
const today = () => `${NOW.slice(8, 10)}/${NOW.slice(5, 7)}`;
const must = <T>(x: T | undefined, what: string): T => {
  if (!x) throw new HttpError(`Không tìm thấy ${what}.`, 404);
  return x;
};
const text = (v: unknown, what: string) => {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) throw new HttpError(`Nhập ${what}.`);
  return s;
};
const allBouts = () => store().events.flatMap((e) => e.bouts);

// ---------- DTOs
const fighterDTO = (f: StoredFighter): ProFighter => {
  let win = f.baseWin, loss = f.baseLoss, draw = f.baseDraw;
  for (const b of allBouts()) {
    if (!b.result || (b.redId !== f.id && b.blueId !== f.id)) continue;
    if (b.result.winner === "DRAW") draw++;
    else if ((b.result.winner === "RED") === (b.redId === f.id)) win++;
    else loss++;
  }
  const { baseWin: _w, baseLoss: _l, baseDraw: _d, ...rest } = f;
  return { ...rest, win, loss, draw };
};
const fighterName = (id: string) => store().fighters.find((f) => f.id === id)?.name ?? "(đã xóa)";
const eventDTO = (e: StoredEvent): ProEvent => ({
  ...e,
  leagueName: store().leagues.find((l) => l.id === e.leagueId)?.name ?? "—",
  bouts: e.bouts.map((b, i) => ({ ...b, order: i + 1, redName: fighterName(b.redId), blueName: fighterName(b.blueId), division: store().fighters.find((f) => f.id === b.redId)?.division ?? "—" })),
});
const leagueDTO = (l: StoredLeague): League => {
  const { archivedEvents, ...rest } = l;
  return { ...rest, events: archivedEvents + store().events.filter((e) => e.leagueId === l.id).length };
};
const tableDTO = (t: StoredTable): RankTable => {
  const { countedBouts: _c, ...rest } = t;
  return rest;
};

// ---------- leagues
function saveLeague(id: string | null, input: LeagueInput) {
  const v = { name: text(input.name, "tên hệ thống"), kind: input.kind, season: text(input.season, "mùa giải"), active: !!input.active };
  if (id) return void Object.assign(must(store().leagues.find((l) => l.id === id), "hệ thống giải"), v);
  store().leagues.push({ id: nextId("L"), archivedEvents: 0, ...v });
}
function deleteLeague(id: string) {
  const n = store().events.filter((e) => e.leagueId === id).length;
  if (n) throw new HttpError(`Hệ thống còn ${n} event PRO — chuyển hoặc xóa các event trước.`, 409);
  store().leagues = store().leagues.filter((l) => l.id !== id);
}

// ---------- events + fight card
const proEvent = (id: string) => must(store().events.find((e) => e.id === id), "event");
function saveEvent(id: string | null, input: ProEventInput) {
  must(store().leagues.find((l) => l.id === input.leagueId), "hệ thống giải");
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input.start ?? "")) throw new HttpError("Nhập thời gian bắt đầu.");
  const v = { name: text(input.name, "tên event"), leagueId: input.leagueId, start: input.start, venue: text(input.venue, "địa điểm"), status: input.status };
  if (id) return void Object.assign(proEvent(id), v);
  store().events.unshift({ id: nextId("PE"), bouts: [], ...v });
}
function deleteEvent(id: string) {
  const e = proEvent(id);
  if (e.bouts.some((b) => b.result)) throw new HttpError("Event đã có kết quả trận — không xóa được. Đặt trạng thái Đã kết thúc.", 409);
  store().events = store().events.filter((x) => x.id !== id);
}
function addBout(eventId: string, input: { redId: string; blueId: string; mainEvent: boolean }) {
  const e = proEvent(eventId);
  if (e.status === "ENDED") throw new HttpError("Event đã kết thúc — không thêm trận.", 409);
  if (!input.redId || !input.blueId || input.redId === input.blueId) throw new HttpError("Chọn hai võ sĩ khác nhau.");
  must(store().fighters.find((f) => f.id === input.redId), "võ sĩ góc đỏ");
  must(store().fighters.find((f) => f.id === input.blueId), "võ sĩ góc xanh");
  const busy = e.bouts.find((b) => [b.redId, b.blueId].some((x) => x === input.redId || x === input.blueId));
  if (busy) throw new HttpError("Một võ sĩ đã có trận khác trong event này.", 409);
  if (input.mainEvent) e.bouts.forEach((b) => (b.mainEvent = false));
  // the main event closes the card
  const bout = { id: nextId("B"), redId: input.redId, blueId: input.blueId, mainEvent: !!input.mainEvent, result: null };
  const mainIdx = e.bouts.findIndex((b) => b.mainEvent);
  if (!bout.mainEvent && mainIdx >= 0) e.bouts.splice(mainIdx, 0, bout);
  else e.bouts.push(bout);
}
const bout = (e: StoredEvent, id: string) => must(e.bouts.find((b) => b.id === id), "trận");
function deleteBout(eventId: string, boutId: string) {
  const e = proEvent(eventId);
  if (bout(e, boutId).result) throw new HttpError("Trận đã có kết quả — xóa kết quả trước.", 409);
  e.bouts = e.bouts.filter((b) => b.id !== boutId);
}
function moveBout(eventId: string, boutId: string, dir: number) {
  const e = proEvent(eventId);
  const i = e.bouts.findIndex((b) => b.id === boutId);
  const j = i + (dir < 0 ? -1 : 1);
  if (i < 0 || j < 0 || j >= e.bouts.length) return;
  [e.bouts[i], e.bouts[j]] = [e.bouts[j], e.bouts[i]];
}
function setResult(eventId: string, boutId: string, result: BoutResult | null) {
  const b = bout(proEvent(eventId), boutId);
  if (result && (result.winner === "DRAW") !== (result.method === "DRAW")) throw new HttpError("Kết quả hòa phải đi với hình thức Hòa.");
  if (!result) {
    const counted = store().rankings.some((t) => t.countedBouts.includes(boutId));
    if (counted) throw new HttpError("Kết quả đã được tính vào bảng xếp hạng — không xóa được.", 409);
  }
  b.result = result;
}

// ---------- fighters
function saveFighter(id: string | null, input: ProFighterInput) {
  const num = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));
  const base = {
    name: text(input.name, "họ tên"),
    nickname: input.nickname?.trim() || null,
    division: text(input.division, "hạng cân"),
    unit: text(input.unit, "đơn vị"),
    corner: input.corner === "blue" ? ("blue" as const) : ("red" as const),
    rank: input.rank ? num(input.rank) || null : null,
    active: !!input.active,
  };
  if (id) {
    const f = must(store().fighters.find((x) => x.id === id), "võ sĩ");
    // The form edits the full record: keep fight-card results, store the rest as the base record.
    const now = fighterDTO(f);
    Object.assign(f, base, { baseWin: f.baseWin + num(input.win) - now.win, baseLoss: f.baseLoss + num(input.loss) - now.loss, baseDraw: f.baseDraw + num(input.draw) - now.draw });
    if (f.baseWin < 0 || f.baseLoss < 0 || f.baseDraw < 0) throw new HttpError("Thành tích không được thấp hơn số trận đã ghi trên thẻ đấu.");
    return;
  }
  store().fighters.push({ id: nextId("F"), ...base, baseWin: num(input.win), baseLoss: num(input.loss), baseDraw: num(input.draw) });
}
function deleteFighter(id: string) {
  if (allBouts().some((b) => b.redId === id || b.blueId === id)) throw new HttpError("Võ sĩ đang có trên thẻ đấu — gỡ khỏi các trận trước.", 409);
  store().fighters = store().fighters.filter((f) => f.id !== id);
  store().rankings.forEach((t) => t.rows.forEach((r) => r.fighterId === id && (r.fighterId = null)));
}

// ---------- rankings
const table = (id: string) => must(store().rankings.find((t) => t.id === id), "bảng xếp hạng");
function recalculate(id: string) {
  const t = table(id);
  const before = t.rows.map((r) => r.id);
  let counted = 0;
  for (const b of allBouts()) {
    if (!b.result || b.result.winner === "DRAW" || t.countedBouts.includes(b.id)) continue;
    const winnerId = b.result.winner === "RED" ? b.redId : b.blueId;
    const row = t.rows.find((r) => r.fighterId === winnerId);
    const inTable = t.rows.some((r) => r.fighterId === b.redId || r.fighterId === b.blueId);
    if (!inTable) continue;
    if (row) row.points += POINTS.win + (b.result.method === "SUBMISSION" ? POINTS.submissionBonus : 0);
    t.countedBouts.push(b.id);
    counted++;
  }
  t.rows.sort((a, b) => b.points - a.points);
  t.rows.forEach((r, i) => (r.move = before.indexOf(r.id) - i));
  t.updated = today();
  return { counted };
}
function setPoints(id: string, rowId: string, points: unknown) {
  const p = Math.floor(Number(points));
  if (!Number.isFinite(p) || p < 0) throw new HttpError("Điểm phải là số không âm.");
  const t = table(id);
  must(t.rows.find((r) => r.id === rowId), "dòng xếp hạng").points = p;
  t.updated = today();
}
function addRow(id: string, fighterId: string) {
  const t = table(id);
  const f = must(store().fighters.find((x) => x.id === fighterId), "võ sĩ");
  if (t.rows.some((r) => r.fighterId === fighterId)) throw new HttpError(`${f.name} đã có trong bảng.`, 409);
  t.rows.push({ id: nextId("R"), fighterId, name: f.name, unit: f.unit, points: 0, move: 0 });
}
function removeRow(id: string, rowId: string) {
  const t = table(id);
  t.rows = t.rows.filter((r) => r.id !== rowId);
}

export const proRoutes = [
  route("GET /pro/leagues", () => store().leagues.map(leagueDTO)),
  route("POST /pro/leagues", ({ body }) => saveLeague(null, body)),
  route("PATCH /pro/leagues/:id", ({ params, body }) => saveLeague(params.id, body)),
  route("DELETE /pro/leagues/:id", ({ params }) => deleteLeague(params.id)),

  route("GET /pro/events", () => store().events.map(eventDTO)),
  route("POST /pro/events", ({ body }) => saveEvent(null, body)),
  route("PATCH /pro/events/:id", ({ params, body }) => saveEvent(params.id, body)),
  route("DELETE /pro/events/:id", ({ params }) => deleteEvent(params.id)),
  route("POST /pro/events/:id/bouts", ({ params, body }) => addBout(params.id, body)),
  route("DELETE /pro/events/:id/bouts/:boutId", ({ params }) => deleteBout(params.id, params.boutId)),
  route("POST /pro/events/:id/bouts/:boutId/move", ({ params, body }) => moveBout(params.id, params.boutId, body.dir)),
  route("PUT /pro/events/:id/bouts/:boutId/result", ({ params, body }) => setResult(params.id, params.boutId, body.result)),

  route("GET /pro/fighters", () => store().fighters.map(fighterDTO)),
  route("POST /pro/fighters", ({ body }) => saveFighter(null, body)),
  route("PATCH /pro/fighters/:id", ({ params, body }) => saveFighter(params.id, body)),
  route("DELETE /pro/fighters/:id", ({ params }) => deleteFighter(params.id)),

  route("GET /pro/rankings", () => store().rankings.map(tableDTO)),
  route("GET /pro/point-rules", () => ({ rules: RULES, factorNote: "Hệ số giải: Quốc gia ×1,0 · Khu vực ×0,6 · Phong trào ×0,3" })),
  route("POST /pro/rankings/:id/recalculate", ({ params }) => recalculate(params.id)),
  route("POST /pro/rankings/:id/publish", ({ params, body }) => void (table(params.id).publishedAt = body.published ? NOW : null)),
  route("PATCH /pro/rankings/:id/rows/:rowId", ({ params, body }) => setPoints(params.id, params.rowId, body.points)),
  route("POST /pro/rankings/:id/rows", ({ params, body }) => addRow(params.id, body.fighterId)),
  route("DELETE /pro/rankings/:id/rows/:rowId", ({ params }) => removeRow(params.id, params.rowId)),
];
