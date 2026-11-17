import type { Announcement, AnnouncementInput } from "@/api/competition/announcements";
import { NOW } from "@/lib/clock";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";
import type { AnnouncementType } from "@/types/domain";

const eventOf = (id: number) => {
  const n = getCompetitionDb().announcements.find((x) => x.id === id);
  if (!n) throw new HttpError("Không tìm thấy thông báo.", 404);
  return n.event_id;
};

const sorted = (eventId: string) =>
  getCompetitionDb()
    .announcements.filter((n) => n.event_id === eventId)
    .sort((a, b) => a.order - b.order);

// GET /events/:id/announcements — in display order.
async function listAnnouncements(eventId: string): Promise<Announcement[]> {
  return sorted(eventId).map((n) => ({
    id: n.id,
    eventId: n.event_id,
    type: n.type,
    title: n.title,
    body: n.body,
    image: n.image,
    isVisible: n.is_visible,
    createdAt: n.created_at,
  }));
}

// POST /events/:id/announcements | PUT /announcements/:id
async function saveAnnouncement(eventId: string, id: number | null, input: AnnouncementInput) {
  if (!input.title.trim()) throw new HttpError("Nhập tiêu đề.");
  if (!input.body.trim() && !input.image) throw new HttpError("Cần ít nhất nội dung chữ hoặc một ảnh.");
  const db = getCompetitionDb();
  const list = sorted(eventId);
  const data = {
    type: input.type,
    title: input.title.trim(),
    body: input.body,
    image: input.image,
    is_visible: input.isVisible,
  };
  let item = id ? db.announcements.find((n) => n.id === id) : undefined;
  if (item) Object.assign(item, data);
  else {
    item = {
      id: Date.now() % 1e6,
      event_id: eventId,
      created_at: NOW,
      order: 0,
      ...data,
    };
    db.announcements.push(item);
  }
  const rest = list.filter((n) => n !== item);
  rest.splice(Math.max(0, Math.min(rest.length, input.position - 1)), 0, item);
  rest.forEach((n, i) => (n.order = i));
}

// PATCH /announcements/:id { is_visible }
async function setAnnouncementVisible(id: number, visible: boolean) {
  const n = getCompetitionDb().announcements.find((x) => x.id === id);
  if (n) n.is_visible = visible;
}

// POST /announcements/:id/move — swaps with the neighbour above (-1) or below (+1).
async function moveAnnouncement(eventId: string, id: number, dir: -1 | 1) {
  const list = sorted(eventId);
  const i = list.findIndex((n) => n.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i].order, list[j].order] = [list[j].order, list[i].order];
}

// DELETE /announcements/:id
async function deleteAnnouncement(id: number) {
  const db = getCompetitionDb();
  db.announcements = db.announcements.filter((n) => n.id !== id);
}

export const announcementRoutes = [
  route("GET /events/:id/announcements", ({ params }) => listAnnouncements(params.id)),
  route("POST /events/:id/announcements", ({ params, body }) => saveAnnouncement(params.id, null, body)),
  route("PUT /announcements/:id", ({ params, body }) => saveAnnouncement(eventOf(+params.id), +params.id, body)),
  route("PATCH /announcements/:id", ({ params, body }) => setAnnouncementVisible(+params.id, body.isVisible)),
  route("POST /announcements/:id/move", ({ params, body }) => moveAnnouncement(eventOf(+params.id), +params.id, body.dir)),
  route("DELETE /announcements/:id", ({ params }) => deleteAnnouncement(+params.id)),
];
