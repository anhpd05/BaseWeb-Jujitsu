import { NOW } from "@/lib/clock";
import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import { ensureReferees } from "@/mocks/referees";
import type { CatalogReferee, EventReferee, MockData } from "@/types/domain";

export type EventRefereeDTO = {
  id: string;
  refereeId: number;
  name: string;
  level: string;
  nationality: string;
  birthYear: number | null;
  unitId: number;
  unitName: string;
  unitShort: string;
  color: string;
  neutral: boolean;
  note: string;
  createdAt: string;
  capturedAt: string;
  /** The catalog record now has another unit than the snapshot (null unit = none). */
  drift: { currentUnitId: number | null; currentUnitName: string } | null;
};

export type CatalogRefereeDTO = {
  id: number;
  name: string;
  level: string;
  nationality: string;
  birthYear: number | null;
  unitId: number | null;
  unitName: string | null;
  unitShort: string | null;
  inEvent: boolean;
};

export type RefereeProfileDTO = Omit<CatalogRefereeDTO, "inEvent">;

const toProfile = (d: MockData, c: CatalogReferee): RefereeProfileDTO => {
  const u = d.units.find((x) => x.id === c.unit_id);
  return { id: c.id, name: c.full_name, level: c.level, nationality: c.nationality, birthYear: c.birth_year, unitId: c.unit_id, unitName: u?.name ?? null, unitShort: u?.short_name ?? null };
};

function db(): MockData {
  const d = getMockDb();
  ensureReferees(d);
  return d;
}

const toDTO = (d: MockData, r: EventReferee): EventRefereeDTO => {
  const s = r.referee_snapshot;
  const c = d.refCatalog!.find((x) => x.id === r.referee_id);
  const cur = c ? d.units.find((u) => u.id === c.unit_id) : undefined;
  return {
    id: r.id,
    refereeId: r.referee_id,
    name: s.full_name,
    level: s.level,
    nationality: s.nationality,
    birthYear: s.birth_year,
    unitId: s.unit_id,
    unitName: s.unit_name,
    unitShort: s.unit_short,
    color: d.units.find((u) => u.id === s.unit_id)?.color ?? "#999",
    neutral: r.is_neutral,
    note: r.note,
    createdAt: r.created_at,
    capturedAt: s.captured_at,
    drift: c && c.unit_id !== s.unit_id ? { currentUnitId: c.unit_id, currentUnitName: cur?.name ?? "Chưa có đơn vị" } : null,
  };
};

function findEventRef(id: string) {
  const r = db().eventRefs!.find((x) => x.id === id);
  if (!r) throw new ApiError("Không tìm thấy trọng tài trong giải.", 404);
  return r;
}

// GET /events/:id/referees
export async function listEventReferees(eventId: string): Promise<EventRefereeDTO[]> {
  await latency(120);
  const d = db();
  return d.eventRefs!.filter((r) => r.event_id === eventId).map((r) => toDTO(d, r));
}

// GET /referees?event=:id — the system catalog, flagged with who is already in the event.
export async function listCatalog(eventId: string): Promise<CatalogRefereeDTO[]> {
  await latency(120);
  const d = db();
  const inEvent = new Set(d.eventRefs!.filter((r) => r.event_id === eventId).map((r) => r.referee_id));
  return d.refCatalog!.map((c) => ({ ...toProfile(d, c), inEvent: inEvent.has(c.id) }));
}

export type AddPick = { refereeId: number; neutral: boolean; note: string };
export type AddResult = { added: { id: string; name: string }[]; failed: { refereeId: number; name: string; error: string }[] };

// POST /events/:id/referees — each pick is added separately (snapshot taken now); some may fail.
export async function addReferees(eventId: string, picks: AddPick[]): Promise<AddResult> {
  await latency();
  const d = db();
  const res: AddResult = { added: [], failed: [] };
  picks.forEach((p) => {
    const c = d.refCatalog!.find((x) => x.id === p.refereeId)!;
    if (c.busyElsewhere) return res.failed.push({ refereeId: c.id, name: c.full_name, error: "Hồ sơ đang ở một giải active khác — chưa thêm được." });
    const u = d.units.find((x) => x.id === c.unit_id)!;
    const id = `ER${d.eventRefs!.length + 1 + Math.floor(Math.random() * 900)}`;
    d.eventRefs!.push({
      id,
      referee_id: c.id,
      event_id: eventId,
      referee_snapshot: { full_name: c.full_name, level: c.level, birth_year: c.birth_year, nationality: c.nationality, unit_id: u.id, unit_name: u.name, unit_short: u.short_name, captured_at: NOW },
      is_neutral: p.neutral,
      note: p.note.slice(0, 255),
      created_at: NOW,
    });
    res.added.push({ id, name: c.full_name });
  });
  return res;
}

export type CatalogInput = { name: string; unitId: number; level: string; nationality: string; birthYear: number | null };

// POST /referees — new catalog record (not added to any event).
export async function createCatalogReferee(input: CatalogInput) {
  await latency();
  const d = db();
  d.refCatalog!.unshift({ id: 900 + d.refCatalog!.length, full_name: input.name.trim(), avatar_url: null, birth_year: input.birthYear, level: input.level || "—", nationality: input.nationality || "—", unit_id: input.unitId, status: "ACTIVE" });
}

// PATCH /referees/:id { unit_id } — catalog records need a home unit before joining an event.
export async function setCatalogUnit(refereeId: number, unitId: number) {
  await latency();
  db().refCatalog!.find((x) => x.id === refereeId)!.unit_id = unitId;
}

export type RefereeProfileInput = { name: string; level: string; nationality: string };

// GET /referees — the whole system catalog (hồ sơ trọng tài), independent of any event.
export async function listRefereeProfiles(): Promise<RefereeProfileDTO[]> {
  await latency(100);
  const d = db();
  return d.refCatalog!.map((c) => toProfile(d, c));
}

// GET /referees/:id
export async function getRefereeProfile(id: number): Promise<RefereeProfileDTO> {
  await latency(80);
  const d = db();
  const c = d.refCatalog!.find((x) => x.id === id);
  if (!c) throw new ApiError("Không tìm thấy trọng tài.", 404);
  return toProfile(d, c);
}

// PATCH /referees/:id — edits the system record only; event snapshots keep their own copy.
export async function saveRefereeProfile(id: number, input: RefereeProfileInput) {
  await latency();
  const c = db().refCatalog!.find((x) => x.id === id);
  if (!c) throw new ApiError("Không tìm thấy trọng tài.", 404);
  Object.assign(c, { full_name: input.name, level: input.level, nationality: input.nationality });
}

export type SnapshotInput = { name: string; level: string; nationality: string; unitId: number; neutral: boolean };

// PUT /events/:id/referees/:erId — edits the event snapshot only.
export async function updateSnapshot(id: string, input: SnapshotInput) {
  await latency();
  const d = db();
  const r = findEventRef(id);
  const u = d.units.find((x) => x.id === input.unitId)!;
  Object.assign(r.referee_snapshot, { full_name: input.name, level: input.level, nationality: input.nationality, unit_id: u.id, unit_name: u.name, unit_short: u.short_name });
  r.is_neutral = input.neutral;
}

// POST /events/:id/referees/:erId/accept-unit — takes the catalog's current unit into the snapshot.
export async function acceptUnitDrift(id: string) {
  await latency();
  const d = db();
  const r = findEventRef(id);
  const c = d.refCatalog!.find((x) => x.id === r.referee_id)!;
  const u = d.units.find((x) => x.id === c.unit_id);
  if (!u) throw new ApiError("Hồ sơ hệ thống chưa có đơn vị.");
  Object.assign(r.referee_snapshot, { unit_id: u.id, unit_name: u.name, unit_short: u.short_name });
}

/** Seats and fixed roles held by an event referee (blocks removal). */
export function assignmentsOf(d: MockData, erId: string) {
  let count = 0;
  const bouts: string[] = [];
  d.matches.forEach((m) => {
    const roles = [...Object.values(m.seats ?? {}).filter((s) => s.rid === erId), ...Object.values(m.fixed ?? {}).filter((v) => v === erId)];
    if (roles.length) {
      count += roles.length;
      bouts.push(`#${m.bout_number ?? "?"}`);
    }
  });
  return { count, bouts };
}

// GET /events/:id/referees/:erId/assignments
export async function getAssignments(id: string) {
  await latency(100);
  return assignmentsOf(db(), id);
}

// DELETE /events/:id/referees/:erId — refused while the referee holds seats.
export async function removeEventReferee(id: string) {
  await latency();
  const d = db();
  if (assignmentsOf(d, id).count) throw new ApiError("Trọng tài đang có ghế phân công. Gỡ phân công trước.", 409);
  d.eventRefs = d.eventRefs!.filter((x) => x.id !== id);
}
