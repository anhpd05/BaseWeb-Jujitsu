import { NOW } from "@/lib/clock";
import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import type { AnnouncementType } from "@/types/domain";

export type Announcement = {
  id: number;
  eventId: string;
  type: AnnouncementType;
  title: string;
  body: string;
  /** URL, or a non-URL marker when the server has an image without preview. */
  image: string | null;
  isVisible: boolean;
  createdAt: string;
};

export type AnnouncementInput = { type: AnnouncementType; title: string; body: string; image: string | null; isVisible: boolean; /** 1-based display position */ position: number };

const sorted = (eventId: string) =>
  getMockDb()
    .announcements.filter((n) => n.event_id === eventId)
    .sort((a, b) => a.order - b.order);

// GET /events/:id/announcements — in display order (the order clubs see them).
export async function listAnnouncements(eventId: string): Promise<Announcement[]> {
  await latency(120);
  return sorted(eventId).map((n) => ({ id: n.id, eventId: n.event_id, type: n.type, title: n.title, body: n.body, image: n.image, isVisible: n.is_visible, createdAt: n.created_at }));
}

// POST /events/:id/announcements | PUT /announcements/:id
export async function saveAnnouncement(eventId: string, id: number | null, input: AnnouncementInput) {
  await latency();
  if (!input.title.trim()) throw new ApiError("Nhập tiêu đề.");
  if (!input.body.trim() && !input.image) throw new ApiError("Cần ít nhất nội dung chữ hoặc một ảnh.");
  const db = getMockDb();
  const list = sorted(eventId);
  const data = { type: input.type, title: input.title.trim(), body: input.body, image: input.image, is_visible: input.isVisible };
  let item = id ? db.announcements.find((n) => n.id === id) : undefined;
  if (item) Object.assign(item, data);
  else {
    item = { id: Date.now() % 1e6, event_id: eventId, created_at: NOW, order: 0, ...data };
    db.announcements.push(item);
  }
  const rest = list.filter((n) => n !== item);
  rest.splice(Math.max(0, Math.min(rest.length, input.position - 1)), 0, item);
  rest.forEach((n, i) => (n.order = i));
}

// PATCH /announcements/:id { is_visible }
export async function setAnnouncementVisible(id: number, visible: boolean) {
  await latency(200);
  const n = getMockDb().announcements.find((x) => x.id === id);
  if (n) n.is_visible = visible;
}

// POST /announcements/:id/move — swaps with the neighbour above (-1) or below (+1).
export async function moveAnnouncement(eventId: string, id: number, dir: -1 | 1) {
  await latency(200);
  const list = sorted(eventId);
  const i = list.findIndex((n) => n.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i].order, list[j].order] = [list[j].order, list[i].order];
}

// DELETE /announcements/:id
export async function deleteAnnouncement(id: number) {
  await latency();
  const db = getMockDb();
  db.announcements = db.announcements.filter((n) => n.id !== id);
}
