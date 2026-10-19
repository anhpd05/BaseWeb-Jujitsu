import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import type { EventStatus, TournamentEvent } from "@/types/domain";

export type EventSummary = {
  id: string;
  name: string;
  startTime: string;
  locationName: string;
  locationAddress: string;
  status: EventStatus;
  posterUrl: string | null;
  /** Big vertical word on the poster. */
  posterWord: string;
  hiddenFromPublic: boolean;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  schedulePublishedAt: string | null;
  categoryCount: number;
  /** Categories that already have a bracket (draft or published). */
  bracketCount: number;
};

export type EventInput = {
  name: string;
  status: EventStatus;
  startTime: string;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  locationName: string;
  locationAddress: string;
  posterUrl: string | null;
};

const toSummary = (e: TournamentEvent): EventSummary => {
  const cats = getMockDb().cats.filter((c) => c.event_id === e.id && !c.hidden);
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
  const e = getMockDb().events.find((x) => x.id === id);
  if (!e) throw new ApiError("Không tìm thấy giải.", 404);
  return e;
}

// GET /events
export async function listEvents(): Promise<EventSummary[]> {
  await latency(120);
  return getMockDb().events.map(toSummary);
}

// POST /events | PUT /events/:id
export async function saveEvent(id: string | null, input: EventInput): Promise<string> {
  await latency();
  const db = getMockDb();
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
  db.events.unshift({ id: newId, hiddenFromPublic: false, schedulePublishedAt: null, kanji: "GIẢI ĐẤU", ...data });
  return newId;
}

// PATCH /events/:id { hiddenFromPublic } — hidden events stay intact, the public pages (/lich-thi-dau, /ket-qua) just don't show them.
export async function setHiddenFromPublic(id: string, hidden: boolean) {
  await latency(200);
  findEvent(id).hiddenFromPublic = hidden;
}

// POST /events/:id/end — results and snapshots are kept, event operations close.
export async function endEvent(id: string) {
  await latency();
  findEvent(id).status = "ENDED";
}

// DELETE /events/:id
export async function deleteEvent(id: string) {
  await latency();
  const db = getMockDb();
  db.events = db.events.filter((x) => x.id !== id);
}

// GET /events/:id/brackets — categories that have a bracket, for the export picker.
export async function listBracketCategories(eventId: string): Promise<{ id: string; name: string; draft: boolean }[]> {
  await latency(100);
  return getMockDb()
    .cats.filter((c) => c.event_id === eventId && c.bracket !== "none")
    .map((c) => ({ id: c.id, name: c.name, draft: c.bracket === "draft" }));
}

// POST /events/:id/brackets/export — one Excel file, one sheet per category. (Prototype: nothing is downloaded.)
export async function exportBrackets(_eventId: string, categoryIds: string[]): Promise<number> {
  await latency();
  return categoryIds.length;
}
