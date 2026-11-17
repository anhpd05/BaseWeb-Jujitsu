import type { EventSummary, EventInput } from "@/api/competition/events";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";
import type { EventStatus, TournamentEvent } from "@/types/domain";

const toSummary = (e: TournamentEvent): EventSummary => {
  const cats = getCompetitionDb().cats.filter((c) => c.event_id === e.id && !c.hidden);
  return {
    id: e.id,
    name: e.name,
    startTime: e.start_time,
    locationName: e.location_name,
    locationAddress: e.location_address,
    status: e.status,
    posterUrl: e.poster_url,
    posterWord: e.kanji || "JUJITSU",
    hiddenFromPublic: e.hiddenFromPublic,
    registrationOpenAt: e.registration_open_at,
    registrationCloseAt: e.registration_close_at,
    schedulePublishedAt: e.schedulePublishedAt,
    categoryCount: cats.length,
    bracketCount: cats.filter((c) => c.bracket !== "none").length,
  };
};

function findEvent(id: string) {
  const e = getCompetitionDb().events.find((x) => x.id === id);
  if (!e) throw new HttpError("Không tìm thấy giải.", 404);
  return e;
}

// GET /events
export async function listEvents(): Promise<EventSummary[]> {
  return getCompetitionDb().events.map(toSummary);
}

// POST /events | PUT /events/:id
async function saveEvent(id: string | null, input: EventInput): Promise<string> {
  const db = getCompetitionDb();
  const data = {
    name: input.name.trim(),
    status: input.status,
    start_time: input.startTime,
    registration_open_at: input.registrationOpenAt,
    registration_close_at: input.registrationCloseAt,
    location_name: input.locationName,
    location_address: input.locationAddress,
    poster_url: input.posterUrl,
  };
  if (id) {
    Object.assign(findEvent(id), data);
    return id;
  }
  const newId = `EV${db.events.length + 11}`;
  db.events.unshift({
    id: newId,
    hiddenFromPublic: false,
    schedulePublishedAt: null,
    kanji: "GIẢI ĐẤU",
    ...data,
  });
  return newId;
}

// PATCH /events/:id { hiddenFromPublic } — hidden events stay intact, the public pages (/lich-thi-dau, /ket-qua) just don't show them.
async function setHiddenFromPublic(id: string, hidden: boolean) {
  findEvent(id).hiddenFromPublic = hidden;
}

// POST /events/:id/end — results and snapshots are kept, event operations close.
async function endEvent(id: string) {
  findEvent(id).status = "ENDED";
}

// DELETE /events/:id
async function deleteEvent(id: string) {
  const db = getCompetitionDb();
  db.events = db.events.filter((x) => x.id !== id);
}

// GET /events/:id/brackets — categories that have a bracket, for the export picker.
async function listBracketCategories(eventId: string): Promise<{ id: string; name: string; draft: boolean }[]> {
  return getCompetitionDb()
    .cats.filter((c) => c.event_id === eventId && c.bracket !== "none")
    .map((c) => ({ id: c.id, name: c.name, draft: c.bracket === "draft" }));
}

// POST /events/:id/brackets/export — one Excel file, one sheet per category. (Prototype: nothing is downloaded.)
async function exportBrackets(_eventId: string, categoryIds: string[]): Promise<number> {
  return categoryIds.length;
}

export const eventRoutes = [
  route("GET /events", () => listEvents()),
  route("POST /events", ({ body }) => saveEvent(null, body)),
  route("PUT /events/:id", ({ params, body }) => saveEvent(params.id, body)),
  route("PATCH /events/:id", ({ params, body }) => setHiddenFromPublic(params.id, body.hiddenFromPublic)),
  route("POST /events/:id/end", ({ params }) => endEvent(params.id)),
  route("DELETE /events/:id", ({ params }) => deleteEvent(params.id)),
  route("GET /events/:id/brackets", ({ params }) => listBracketCategories(params.id)),
  route("POST /events/:id/brackets/export", ({ params, body }) => exportBrackets(params.id, body.categoryIds)),
];
