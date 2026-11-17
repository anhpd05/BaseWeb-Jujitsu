import type { EventRefereeDTO, CatalogRefereeDTO, RefereeProfileDTO, AddPick, AddResult, CatalogInput, RefereeProfileInput, SnapshotInput } from "@/api/competition/referees";
import { NOW } from "@/lib/clock";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";
import { ensureReferees } from "./referee-seed";
import type { CatalogReferee, EventReferee, MockData } from "@/types/domain";

const toProfile = (d: MockData, c: CatalogReferee): RefereeProfileDTO => {
  const u = d.units.find((x) => x.id === c.unit_id);
  return {
    id: c.id,
    name: c.full_name,
    level: c.level,
    nationality: c.nationality,
    birthYear: c.birth_year,
    unitId: c.unit_id,
    unitName: u?.name ?? null,
    unitShort: u?.short_name ?? null,
  };
};

function db(): MockData {
  const d = getCompetitionDb();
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
    drift:
      c && c.unit_id !== s.unit_id
        ? {
            currentUnitId: c.unit_id,
            currentUnitName: cur?.name ?? "Chưa có đơn vị",
          }
        : null,
  };
};

function findEventRef(id: string) {
  const r = db().eventRefs!.find((x) => x.id === id);
  if (!r) throw new HttpError("Không tìm thấy trọng tài trong giải.", 404);
  return r;
}

// GET /events/:id/referees
export async function listEventReferees(eventId: string): Promise<EventRefereeDTO[]> {
  const d = db();
  return d.eventRefs!.filter((r) => r.event_id === eventId).map((r) => toDTO(d, r));
}

// GET /referees?event=:id — the system catalog, flagged with who is already in the event.
async function listCatalog(eventId: string): Promise<CatalogRefereeDTO[]> {
  const d = db();
  const inEvent = new Set(d.eventRefs!.filter((r) => r.event_id === eventId).map((r) => r.referee_id));
  return d.refCatalog!.map((c) => ({
    ...toProfile(d, c),
    inEvent: inEvent.has(c.id),
  }));
}

// POST /events/:id/referees — each pick is added separately (snapshot taken now); some may fail.
async function addReferees(eventId: string, picks: AddPick[]): Promise<AddResult> {
  const d = db();
  const res: AddResult = { added: [], failed: [] };
  picks.forEach((p) => {
    const c = d.refCatalog!.find((x) => x.id === p.refereeId)!;
    if (c.busyElsewhere)
      return res.failed.push({
        refereeId: c.id,
        name: c.full_name,
        error: "Hồ sơ đang ở một giải active khác — chưa thêm được.",
      });
    const u = d.units.find((x) => x.id === c.unit_id)!;
    const id = `ER${d.eventRefs!.length + 1 + Math.floor(Math.random() * 900)}`;
    d.eventRefs!.push({
      id,
      referee_id: c.id,
      event_id: eventId,
      referee_snapshot: {
        full_name: c.full_name,
        level: c.level,
        birth_year: c.birth_year,
        nationality: c.nationality,
        unit_id: u.id,
        unit_name: u.name,
        unit_short: u.short_name,
        captured_at: NOW,
      },
      is_neutral: p.neutral,
      note: p.note.slice(0, 255),
      created_at: NOW,
    });
    res.added.push({ id, name: c.full_name });
  });
  return res;
}

// POST /referees — new catalog record (not added to any event).
async function createCatalogReferee(input: CatalogInput) {
  const d = db();
  d.refCatalog!.unshift({
    id: 900 + d.refCatalog!.length,
    full_name: input.name.trim(),
    avatar_url: null,
    birth_year: input.birthYear,
    level: input.level || "—",
    nationality: input.nationality || "—",
    unit_id: input.unitId,
    status: "ACTIVE",
  });
}

// PATCH /referees/:id { unit_id } — catalog records need a home unit before joining an event.
async function setCatalogUnit(refereeId: number, unitId: number) {
  db().refCatalog!.find((x) => x.id === refereeId)!.unit_id = unitId;
}

// GET /referees — the whole system catalog (hồ sơ trọng tài), independent of any event.
async function listRefereeProfiles(): Promise<RefereeProfileDTO[]> {
  const d = db();
  return d.refCatalog!.map((c) => toProfile(d, c));
}

// GET /referees/:id
async function getRefereeProfile(id: number): Promise<RefereeProfileDTO> {
  const d = db();
  const c = d.refCatalog!.find((x) => x.id === id);
  if (!c) throw new HttpError("Không tìm thấy trọng tài.", 404);
  return toProfile(d, c);
}

// PATCH /referees/:id — edits the system record only; event snapshots keep their own copy.
async function saveRefereeProfile(id: number, input: RefereeProfileInput) {
  const c = db().refCatalog!.find((x) => x.id === id);
  if (!c) throw new HttpError("Không tìm thấy trọng tài.", 404);
  Object.assign(c, {
    full_name: input.name,
    level: input.level,
    nationality: input.nationality,
  });
}

// PUT /events/:id/referees/:erId — edits the event snapshot only.
async function updateSnapshot(id: string, input: SnapshotInput) {
  const d = db();
  const r = findEventRef(id);
  const u = d.units.find((x) => x.id === input.unitId)!;
  Object.assign(r.referee_snapshot, {
    full_name: input.name,
    level: input.level,
    nationality: input.nationality,
    unit_id: u.id,
    unit_name: u.name,
    unit_short: u.short_name,
  });
  r.is_neutral = input.neutral;
}

// POST /events/:id/referees/:erId/accept-unit — takes the catalog's current unit into the snapshot.
async function acceptUnitDrift(id: string) {
  const d = db();
  const r = findEventRef(id);
  const c = d.refCatalog!.find((x) => x.id === r.referee_id)!;
  const u = d.units.find((x) => x.id === c.unit_id);
  if (!u) throw new HttpError("Hồ sơ hệ thống chưa có đơn vị.");
  Object.assign(r.referee_snapshot, {
    unit_id: u.id,
    unit_name: u.name,
    unit_short: u.short_name,
  });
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
async function getAssignments(id: string) {
  return assignmentsOf(db(), id);
}

// DELETE /events/:id/referees/:erId — refused while the referee holds seats.
async function removeEventReferee(id: string) {
  const d = db();
  if (assignmentsOf(d, id).count) throw new HttpError("Trọng tài đang có ghế phân công. Gỡ phân công trước.", 409);
  d.eventRefs = d.eventRefs!.filter((x) => x.id !== id);
}

export const refereeRoutes = [
  route("GET /events/:id/referees", ({ params }) => listEventReferees(params.id)),
  route("GET /events/:id/referee-candidates", ({ params }) => listCatalog(params.id)),
  route("POST /events/:id/referees", ({ params, body }) => addReferees(params.id, body.picks)),
  route("GET /referees", () => listRefereeProfiles()),
  route("POST /referees", ({ body }) => createCatalogReferee(body)),
  route("GET /referees/:id", ({ params }) => getRefereeProfile(+params.id)),
  route("PATCH /referees/:id", ({ params, body }) => saveRefereeProfile(+params.id, body)),
  route("PATCH /referees/:id/unit", ({ params, body }) => setCatalogUnit(+params.id, body.unitId)),
  route("PUT /event-referees/:id", ({ params, body }) => updateSnapshot(params.id, body)),
  route("POST /event-referees/:id/accept-unit", ({ params }) => acceptUnitDrift(params.id)),
  route("GET /event-referees/:id/assignments", ({ params }) => getAssignments(params.id)),
  route("DELETE /event-referees/:id", ({ params }) => removeEventReferee(params.id)),
];
