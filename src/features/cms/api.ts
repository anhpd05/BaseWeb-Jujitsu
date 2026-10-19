import { ApiError } from "@/lib/http";
import { toMatchDTO } from "@/features/matches";
import { getMockDb, latency } from "@/lib/mock-db";
import { getCms, type CmsAdmin, type CmsOrder, type CmsProduct, type CmsRole, type CmsVideo } from "@/mocks/cms";

// CMS endpoints of the admin role: commerce, content and system. Every read returns a copy: the screens never touch the store's objects.

export type { CmsAdmin, CmsOrder, CmsProduct, CmsRole, CmsVideo };

const copy = <T>(v: T): T => structuredClone(v);
const find = <T,>(list: T[], pred: (x: T) => boolean, what: string): T => {
  const x = list.find(pred);
  if (!x) throw new ApiError(`Không tìm thấy ${what}.`, 404);
  return x;
};

// ---------- videos ----------

/** `eventId` / `athleteId` / `matchId`: optional links to the shared competition data (Docs content module). */
export type VideoInput = { url: string; title: string; cat: string; order: number; featured: boolean; active: boolean; eventId: string | null; athleteId: number | null; matchId: string | null };
const YOUTUBE = /^https:\/\/(www\.)?youtube\.com\/watch\?v=|^https:\/\/youtu\.be\//;
export const isYoutubeUrl = (u: string) => YOUTUBE.test(u);

/** A video as the list shows it: the linked match is resolved to "#bout · category". */
export type VideoDTO = CmsVideo & { matchLabel: string | null };

// GET /videos
export async function listVideos(): Promise<VideoDTO[]> {
  await latency(100);
  const db = getMockDb();
  return copy(getCms().videos).map((v) => {
    const m = v.matchId ? db.matches.find((x) => x.id === v.matchId) : undefined;
    const dto = m && toMatchDTO(db, m);
    return { ...v, matchLabel: dto ? `#${dto.bout ?? "—"} · ${dto.categoryName}` : null };
  });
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

// ---------- admins, roles ----------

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
  if (r.root) throw new ApiError("Vai trò này khóa sửa.", 403);
  r.perms.forEach((g) => g.items.forEach((i) => (i.on = onIds.includes(i.id))));
}

// POST /roles — starts with no permission
export async function createRole(name: string) {
  await latency();
  const c = getCms();
  c.roles.push({ id: 10 + c.roles.length, name: name.toUpperCase(), perms: c.roles[0].perms.map((g) => ({ mod: g.mod, items: g.items.map((i) => ({ ...i, on: false })) })) });
}
