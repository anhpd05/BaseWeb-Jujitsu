import type { PersonDTO, RegistrationDTO } from "@/api/competition/registrations";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";
import type { Athlete, AthleteSnapshot, Category, Gender, MockData, Registration, RegistrationStatus } from "@/types/domain";

// ---------- response shapes (the contract the backend should return) ----------

// ---------- mapping from the in-memory dataset ----------

function person(db: MockData, r: Registration): PersonDTO {
  const a = db.athletes.find((x) => x.id === r.tttc_athlete_id) as Athlete;
  const s = { ...a, ...(r.snapshot ?? {}) };
  return {
    fullName: s.full_name,
    gender: s.gender,
    dob: s.dob,
    cccd: s.cccd,
    cccdFront: s.cccd_front_url,
    cccdBack: s.cccd_back_url,
    avatar: s.avatar_url,
  };
}

function ageGroup(db: MockData, c: Category): string {
  for (const [k, [min, max]] of Object.entries(db.PRE)) if (min === c.age_min && max === c.age_max) return k;
  if (c.age_min == null && c.age_max == null) return "Mọi lứa";
  return `${c.age_min ?? ""}–${c.age_max ?? ""} tuổi`;
}

export function toDTO(db: MockData, r: Registration): RegistrationDTO {
  const a = db.athletes.find((x) => x.id === r.tttc_athlete_id)!;
  const u = db.units.find((x) => x.id === a.unit_id)!;
  const c = db.cats.find((x) => x.id === r.category_id)!;
  const ev = db.events.find((x) => x.id === r.event_id)!;
  const isTeam = c.type === "TEAM" && r.is_lead !== false;
  return {
    id: r.id,
    eventId: r.event_id,
    eventStart: ev.start_time,
    status: r.status,
    registeredAt: r.registered_at,
    athlete: person(db, r),
    members: (r.children ?? [])
      .map((id) => db.regs.find((x) => x.id === id))
      .filter((x): x is Registration => !!x)
      .map((x) => person(db, x)),
    isTeam,
    unit: { id: u.id, name: u.name, shortName: u.short_name, color: u.color },
    category: {
      id: c.id,
      name: c.name,
      kg: c.kg,
      ageMin: c.age_min,
      ageMax: c.age_max,
      ageGroup: ageGroup(db, c),
      disciplineId: c.discipline_id,
      disciplineName: c.discipline.name_vi,
      isTeam: c.type === "TEAM",
      isLocked: c.isLock,
    },
    otherEntries: db.regs
      .filter((x) => x.tttc_athlete_id === a.id && x.event_id === r.event_id && x.id !== r.id && !x.isDeleted)
      .map((x) => ({
        categoryName: db.cats.find((c2) => c2.id === x.category_id)!.name,
        status: x.status,
      })),
  };
}

function findReg(id: number) {
  const r = getCompetitionDb().regs.find((x) => x.id === id);
  if (!r) throw new HttpError("Không tìm thấy hồ sơ.", 404);
  return r;
}

function assertNotLocked(r: Registration) {
  const c = getCompetitionDb().cats.find((x) => x.id === r.category_id)!;
  if (c.isLock) throw new HttpError(`Nội dung "${c.name}" đã khóa danh sách nên máy chủ từ chối thay đổi. Mở khóa ở màn Khóa danh sách rồi thử lại.`, 409);
}

/** Status applies to the team lead and every member. */
function setStatus(r: Registration, status: RegistrationStatus) {
  const db = getCompetitionDb();
  r.status = status;
  (r.children ?? []).forEach((id) => {
    const m = db.regs.find((x) => x.id === id);
    if (m) m.status = status;
  });
}

// ---------- endpoints ----------

// GET /events/:id/registrations — one row per entry (team = lead row), removed entries excluded.
async function listRegistrations(eventId: string): Promise<RegistrationDTO[]> {
  const db = getCompetitionDb();
  return db.regs.filter((r) => r.event_id === eventId && r.is_lead !== false && !r.isDeleted).map((r) => toDTO(db, r));
}

// POST /registrations/:id/approve
async function approveRegistration(id: number) {
  const r = findReg(id);
  assertNotLocked(r);
  setStatus(r, "CONFIRMED");
}

// POST /registrations/:id/reject — moves a pending entry to DISQUALIFIED.
async function rejectRegistration(id: number) {
  const r = findReg(id);
  assertNotLocked(r);
  setStatus(r, "DISQUALIFIED");
}

// POST /registrations/:id/disqualify — kept on file, can be approved again later.
async function disqualifyRegistration(id: number) {
  setStatus(findReg(id), "DISQUALIFIED");
}

// DELETE /registrations/:id — removes the entry (and team members) from the event. No undo.
async function removeRegistration(id: number, reason: string) {
  const db = getCompetitionDb();
  const r = findReg(id);
  [r, ...(r.children ?? []).map((c) => db.regs.find((x) => x.id === c))].forEach((x) => {
    if (!x) return;
    x.isDeleted = true;
    x.deleted_by = "Ban tổ chức";
    x.deleted_reason = reason.trim() || "-00";
  });
}

// POST /events/:id/registrations/approve-all — each entry is approved separately; locked categories are refused.
async function approveAllPending(eventId: string): Promise<{ approved: number; total: number }> {
  const db = getCompetitionDb();
  const pending = db.regs.filter((r) => r.event_id === eventId && r.is_lead !== false && !r.isDeleted && r.status === "PENDING");
  let approved = 0;
  for (const r of pending) {
    if (db.cats.find((c) => c.id === r.category_id)!.isLock) continue;
    setStatus(r, "CONFIRMED");
    approved++;
  }
  return { approved, total: pending.length };
}

// PATCH /registrations/:id/snapshot — edits this event's copy of the athlete data only.
async function updateSnapshot(id: number, snapshot: AthleteSnapshot) {
  if (!snapshot.full_name?.trim()) throw new HttpError("Họ tên không được để trống.");
  findReg(id).snapshot = { ...snapshot, full_name: snapshot.full_name.trim() };
}

export const registrationRoutes = [
  route("GET /events/:id/registrations", ({ params }) => listRegistrations(params.id)),
  route("POST /events/:id/registrations/approve-all", ({ params }) => approveAllPending(params.id)),
  route("POST /registrations/:id/approve", ({ params }) => approveRegistration(+params.id)),
  route("POST /registrations/:id/reject", ({ params }) => rejectRegistration(+params.id)),
  route("POST /registrations/:id/disqualify", ({ params }) => disqualifyRegistration(+params.id)),
  route("DELETE /registrations/:id", ({ params, body }) => removeRegistration(+params.id, body?.reason ?? "")),
  route("PATCH /registrations/:id/snapshot", ({ params, body }) => updateSnapshot(+params.id, body)),
];
