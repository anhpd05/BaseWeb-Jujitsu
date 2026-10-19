import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import { getCms, type CmsAdmin, type CmsLeague, type CmsOrder, type CmsProduct, type CmsRanking, type CmsRole, type CmsVideo, type ProAthlete, type ProEvent, type ProMatch } from "@/mocks/cms";
import { ensureReferees } from "@/mocks/referees";
import type { CatalogReferee } from "@/types/domain";

// Legacy CMS / PRO / commerce endpoints (admin role). Every read returns a copy: the screens never touch the store's objects.

export type { CmsAdmin, CmsLeague, CmsOrder, CmsProduct, CmsRanking, CmsRole, CmsVideo, ProAthlete, ProEvent, ProMatch };

const copy = <T>(v: T): T => structuredClone(v);
const find = <T,>(list: T[], pred: (x: T) => boolean, what: string): T => {
  const x = list.find(pred);
  if (!x) throw new ApiError(`Không tìm thấy ${what}.`, 404);
  return x;
};

// ---------- PRO athletes ----------

export type ProAthleteInput = Omit<ProAthlete, "id" | "rank" | "w" | "l" | "d" | "updated">;

// GET /athletes
export async function listProAthletes(): Promise<ProAthlete[]> {
  await latency(120);
  return copy(getCms().athletes);
}

export type ProAthleteDetail = { athlete: ProAthlete; history: { event: string; opponent: string; opponentClub: string; corner: "Đỏ" | "Xanh"; result: "win" | "loss" | "pending"; start: string; method: string }[] };

// GET /athletes/:id — with the bouts the athlete fought in PRO events.
export async function getProAthlete(id: number): Promise<ProAthleteDetail> {
  await latency(100);
  const c = getCms();
  const a = find(c.athletes, (x) => x.id === id, "VĐV");
  const history = c.proEvents.flatMap((e) =>
    e.matches
      .filter((m) => m.red.id === a.id || m.blue.id === a.id)
      .map((m) => {
        const red = m.red.id === a.id;
        const opp = red ? m.blue : m.red;
        const won = !!m.win && (m.win === "RED") === red;
        return { event: e.name, opponent: opp.full_name, opponentClub: opp.club, corner: red ? ("Đỏ" as const) : ("Xanh" as const), result: m.win ? (won ? ("win" as const) : ("loss" as const)) : ("pending" as const), start: e.start, method: m.method || "—" };
      }),
  );
  return copy({ athlete: a, history });
}

// POST /athletes | PATCH /athletes/:id
export async function saveProAthlete(id: number | null, input: Partial<ProAthleteInput>) {
  await latency();
  const c = getCms();
  if (id) return void Object.assign(find(c.athletes, (x) => x.id === id, "VĐV"), input);
  c.athletes.unshift({ id: 7100 + c.athletes.length, rank: 0, w: 0, l: 0, d: 0, updated: "2026-11-15", ...(input as ProAthleteInput) });
}

// DELETE /athletes/:id
export async function deleteProAthlete(id: number) {
  await latency();
  const c = getCms();
  c.athletes.splice(c.athletes.findIndex((x) => x.id === id), 1);
}

// ---------- leagues ----------

export type LeagueRow = CmsLeague & { eventCount: number };

// GET /leagues
export async function listLeagues(): Promise<LeagueRow[]> {
  await latency(100);
  const c = getCms();
  return copy(c.leagues.map((l) => ({ ...l, eventCount: c.proEvents.filter((e) => e.league_id === l.id).length })));
}

// GET /leagues/:id — with its events
export async function getLeague(id: number): Promise<{ league: CmsLeague; events: ProEvent[] }> {
  await latency(100);
  const c = getCms();
  return copy({ league: find(c.leagues, (x) => x.id === id, "league"), events: c.proEvents.filter((e) => e.league_id === id) });
}

// POST /leagues | PATCH /leagues/:id
export async function saveLeague(id: number | null, name: string) {
  await latency();
  const c = getCms();
  if (id) return void (find(c.leagues, (x) => x.id === id, "league").name = name);
  c.leagues.push({ id: 40 + c.leagues.length, name, updated: "2026-11-15" });
}

// DELETE /leagues/:id
export async function deleteLeague(id: number) {
  await latency();
  const c = getCms();
  c.leagues.splice(c.leagues.findIndex((x) => x.id === id), 1);
}

// ---------- PRO events & matches ----------

// GET /events
export async function listProEvents(): Promise<ProEvent[]> {
  await latency(100);
  return copy(getCms().proEvents);
}

// GET /events/:id
export async function getProEvent(id: number): Promise<ProEvent> {
  await latency(100);
  return copy(find(getCms().proEvents, (x) => x.id === id, "event"));
}

// PATCH /events/:id
export async function updateProEvent(id: number, input: { name: string; location: string; address: string }) {
  await latency();
  Object.assign(find(getCms().proEvents, (x) => x.id === id, "event"), input);
}

// POST /matches/:id/move — swaps the order with the neighbour above (-1) or below (+1).
export async function moveProMatch(eventId: number, matchId: string, dir: -1 | 1) {
  await latency(150);
  const e = find(getCms().proEvents, (x) => x.id === eventId, "event");
  const ms = [...e.matches].sort((a, b) => a.order - b.order);
  const i = ms.findIndex((m) => m.id === matchId);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ms.length) return;
  [ms[i].order, ms[j].order] = [ms[j].order, ms[i].order];
}

// GET /matches/:id
export async function getProMatch(eventId: number, matchId: string): Promise<{ event: ProEvent; match: ProMatch; referee: string }> {
  await latency(100);
  const e = find(getCms().proEvents, (x) => x.id === eventId, "event");
  const db = getMockDb();
  ensureReferees(db);
  return copy({ event: e, match: find(e.matches, (m) => m.id === matchId, "trận"), referee: db.refCatalog![2].full_name });
}

// PATCH /matches/:id/result
export async function saveProMatchResult(eventId: number, matchId: string, input: { win: "RED" | "BLUE" | "DRAW"; method: string }) {
  await latency();
  const m = find(find(getCms().proEvents, (x) => x.id === eventId, "event").matches, (x) => x.id === matchId, "trận");
  m.win = input.win === "DRAW" ? null : input.win;
  m.method = input.method;
  m.status = "FINISHED";
}

// ---------- referee catalog ----------

export type CatalogRefereeRow = CatalogReferee & { unitName: string | null };

const withUnit = (r: CatalogReferee): CatalogRefereeRow => ({ ...r, unitName: r.unit_id ? (getMockDb().units.find((u) => u.id === r.unit_id)?.name ?? null) : null });

// GET /referees
export async function listCatalogReferees(): Promise<CatalogRefereeRow[]> {
  await latency(100);
  const db = getMockDb();
  ensureReferees(db);
  return copy(db.refCatalog!.map(withUnit));
}

// GET /referees/:id
export async function getCatalogReferee(id: number): Promise<CatalogRefereeRow> {
  await latency(80);
  const db = getMockDb();
  ensureReferees(db);
  return copy(withUnit(find(db.refCatalog!, (x) => x.id === id, "trọng tài")));
}

// PATCH /referees/:id
export async function saveCatalogReferee(id: number, input: { full_name: string; level: string; nationality: string }) {
  await latency();
  const db = getMockDb();
  ensureReferees(db);
  Object.assign(find(db.refCatalog!, (x) => x.id === id, "trọng tài"), input);
}

// ---------- videos ----------

export type VideoInput = { url: string; title: string; cat: string; order: number; featured: boolean; active: boolean };
const YOUTUBE = /^https:\/\/(www\.)?youtube\.com\/watch\?v=|^https:\/\/youtu\.be\//;
export const isYoutubeUrl = (u: string) => YOUTUBE.test(u);

// GET /videos
export async function listVideos(): Promise<CmsVideo[]> {
  await latency(100);
  return copy(getCms().videos);
}

// GET /videos/metadata?url= — title/channel/duration from YouTube (simulated).
export async function fetchVideoMetadata(url: string): Promise<{ title: string; channel: string; duration: string; views: number }> {
  await latency(900);
  if (!isYoutubeUrl(url)) throw new ApiError("Nhập link YouTube hợp lệ trước khi tải metadata.");
  return { title: "Video minh họa từ YouTube", channel: "Kênh minh họa", duration: "08:12", views: 4210 };
}

// POST /videos | PATCH /videos/:id
export async function saveVideo(id: number | null, input: VideoInput) {
  await latency();
  if (!isYoutubeUrl(input.url) || !input.title.trim()) throw new ApiError("Cần link hợp lệ và tiêu đề.");
  const c = getCms();
  if (id) return void Object.assign(find(c.videos, (x) => x.id === id, "video"), input);
  c.videos.unshift({ id: 900 + c.videos.length, publish: "2026-11-15", created: "2026-11-15", views: 0, ...input });
}

// DELETE /videos/:id
export async function deleteVideo(id: number) {
  await latency();
  const c = getCms();
  c.videos.splice(c.videos.findIndex((x) => x.id === id), 1);
}

// ---------- products ----------

// GET /products
export async function listProducts(): Promise<CmsProduct[]> {
  await latency(100);
  return copy(getCms().products);
}

// GET /products/:id
export async function getProduct(id: number): Promise<CmsProduct> {
  await latency(100);
  return copy(find(getCms().products, (x) => x.id === id, "sản phẩm"));
}

// PATCH /products/:id
export async function updateProduct(id: number, input: { name: string; price: number; display: number }) {
  await latency();
  Object.assign(find(getCms().products, (x) => x.id === id, "sản phẩm"), input);
}

// POST /products/:id/variants
export async function addVariant(id: number, input: { name: string; price: number; qty: number }) {
  await latency();
  const p = find(getCms().products, (x) => x.id === id, "sản phẩm");
  p.variants.push({ name: input.name, qty: input.qty, price: input.price || p.price, display: p.display, sold: 0, active: true });
}

// PATCH /products/:id/variants/:name
export async function updateVariant(id: number, name: string, input: { qty: number; price: number; active: boolean }) {
  await latency();
  Object.assign(find(find(getCms().products, (x) => x.id === id, "sản phẩm").variants, (v) => v.name === name, "biến thể"), input);
}

// DELETE /products/:id/variants/:name — a variant that has sold cannot be deleted.
export async function deleteVariant(id: number, name: string) {
  await latency();
  const p = find(getCms().products, (x) => x.id === id, "sản phẩm");
  const v = find(p.variants, (x) => x.name === name, "biến thể");
  if (v.sold > 0) throw new ApiError(`Biến thể đã bán (${v.sold}) — không được xóa.`, 409);
  p.variants.splice(p.variants.indexOf(v), 1);
}

export type NewProductInput = {
  name: string;
  description: string;
  price: number;
  display: number;
  option: string;
  specs: [string, string][];
  variants: { name: string; price: string; display: string; qty: string }[];
};
export type NewProductResult = { parent: string; created: string[]; failed: string[] };

// POST /products then POST /products/:id/variants for each variant — a failing variant does not roll back the parent.
export async function createProduct(input: NewProductInput): Promise<NewProductResult> {
  await latency(600);
  if (!input.name.trim() || !input.price) throw new ApiError("Nhập tên dòng và giá mặc định.");
  const created = input.variants.filter((v) => v.name && v.qty);
  const failed = input.variants.map((v, i) => ({ v, i })).filter(({ v }) => !v.name || !v.qty).map(({ v, i }) => `${v.name || `Biến thể ${i + 1}`} — thiếu tên hoặc số lượng, chưa tạo`);
  const c = getCms();
  c.products.unshift({
    id: 650 + c.products.length,
    name: input.name,
    price: input.price,
    display: input.display || input.price,
    rating: 0,
    sold: 0,
    views: 0,
    active: true,
    tag: "",
    updated: "2026-11-15",
    variants: created.map((v) => ({ name: v.name, qty: +v.qty || 0, price: +v.price || input.price, display: +v.display || input.display || input.price, sold: 0, active: true })),
  });
  return { parent: input.name, created: created.map((v) => v.name), failed };
}

// ---------- orders ----------

// GET /orders
export async function listOrders(): Promise<CmsOrder[]> {
  await latency(100);
  return copy(getCms().orders);
}

// GET /orders/:code
export async function getOrder(code: string): Promise<CmsOrder> {
  await latency(100);
  return copy(find(getCms().orders, (x) => x.code === code, "đơn hàng"));
}

/** Allowed order status transitions (the only ones the source exposes). */
export const ORDER_NEXT: Record<string, string[]> = {
  PAID: ["APPROVED"],
  APPROVED: ["READY_TO_SHIP", "CANCELLED"],
  RETURN_REQUESTED: ["APPROVED_RETURN", "RETURN_REJECTED"],
  APPROVED_RETURN: ["RETURNED"],
  RETURNED: ["REFUNDED"],
};

// PATCH /orders/:code/status
export async function transitionOrder(code: string, to: string) {
  await latency();
  const o = find(getCms().orders, (x) => x.code === code, "đơn hàng");
  if (!(ORDER_NEXT[o.status] ?? []).includes(to)) throw new ApiError("Chuyển trạng thái không hợp lệ.", 409);
  o.status = to;
}

// ---------- admins, roles, rankings ----------

// GET /admins
export async function listAdmins(): Promise<CmsAdmin[]> {
  await latency(100);
  return copy(getCms().admins);
}

// PUT /admins/:username/role
export async function assignRole(username: string, role: string) {
  await latency();
  find(getCms().admins, (x) => x.username === username, "tài khoản").role = role;
}

// GET /roles
export async function listRoles(): Promise<CmsRole[]> {
  await latency(100);
  return copy(getCms().roles);
}

// PUT /roles/:id/permissions — ids of the permissions that are on.
export async function saveRolePermissions(id: number, onIds: number[]) {
  await latency();
  const r = find(getCms().roles, (x) => x.id === id, "vai trò");
  if (r.root || r.viewOnly) throw new ApiError("Vai trò này khóa sửa.", 403);
  r.perms.forEach((g) => g.items.forEach((i) => (i.on = onIds.includes(i.id))));
}

// POST /roles — starts with no permission
export async function createRole(name: string) {
  await latency();
  const c = getCms();
  c.roles.push({ id: 10 + c.roles.length, name: name.toUpperCase(), perms: c.roles[4].perms.map((g) => ({ mod: g.mod, items: g.items.map((i) => ({ ...i, on: false })) })) });
}

// GET /rankings
export async function listRankings(): Promise<{ rankings: CmsRanking[]; athletes: ProAthlete[]; weightClasses: string[] }> {
  await latency(100);
  const c = getCms();
  return copy({ rankings: c.rankings, athletes: c.athletes, weightClasses: c.weightClasses });
}

// PUT /rankings/:weightClass
export async function saveRanking(weightClass: string, list: number[], unranked: number[]) {
  await latency();
  const r = find(getCms().rankings, (x) => x.wc === weightClass, "hạng cân");
  r.list = list;
  r.unranked = unranked;
}

export const weightClasses = () => getCms().weightClasses;
export const leagueNames = () => getCms().leagues.map((l) => l.name);
