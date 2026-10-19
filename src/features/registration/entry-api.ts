import { NOW } from "@/lib/clock";
import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import type { RegistrationStatus } from "@/types/domain";
import { toDTO, type RegistrationDTO } from "./api";

// The club's side of registration: it only ever sees and changes its own unit's entries.

/** One entry of the club in an event; removed entries are kept (with the reason) so the club can see them. */
export type ClubEntryDTO = RegistrationDTO & {
  removed: boolean;
  removedBy: string;
  /** Empty when BTC removed the entry without a reason. */
  removedReason: string;
};

/** Every person-level entry of the club's athletes in the event (team members included), for "taken" checks. */
export type AthleteEntryDTO = {
  registrationId: number;
  athleteId: number;
  categoryId: string;
  categoryName: string;
  status: RegistrationStatus;
  removed: boolean;
  /** true = team lead, false = team member, null = individual entry. */
  isLead: boolean | null;
  isTeamCategory: boolean;
};

const unitOf = (athleteId: number) => getMockDb().athletes.find((a) => a.id === athleteId)!.unit_id;

// GET /events/:id/units/:unitId/registrations — one row per entry (team = lead row), newest first, removed ones included.
export async function listClubEntries(eventId: string, unitId: number): Promise<ClubEntryDTO[]> {
  await latency(150);
  const db = getMockDb();
  return db.regs
    .filter((r) => r.event_id === eventId && r.is_lead !== false && unitOf(r.tttc_athlete_id) === unitId)
    .map((r) => ({
      ...toDTO(db, r),
      removed: r.isDeleted,
      removedBy: r.deleted_by || "Ban tổ chức",
      removedReason: !r.deleted_reason || r.deleted_reason === "-00" ? "" : r.deleted_reason,
    }))
    .sort((a, b) => (a.registeredAt < b.registeredAt ? 1 : -1));
}

// GET /events/:id/units/:unitId/athlete-entries
export async function listAthleteEntries(eventId: string, unitId: number): Promise<AthleteEntryDTO[]> {
  await latency(120);
  const db = getMockDb();
  return db.regs
    .filter((r) => r.event_id === eventId && unitOf(r.tttc_athlete_id) === unitId)
    .map((r) => {
      const c = db.cats.find((x) => x.id === r.category_id)!;
      return { registrationId: r.id, athleteId: r.tttc_athlete_id, categoryId: c.id, categoryName: c.name, status: r.status, removed: r.isDeleted, isLead: r.is_lead, isTeamCategory: c.type === "TEAM" };
    });
}

function assertOpenCategory(categoryId: string, type: "INDIVIDUAL" | "TEAM") {
  const c = getMockDb().cats.find((x) => x.id === categoryId);
  if (!c) throw new ApiError("Không tìm thấy nội dung.", 404);
  if (c.type !== type) throw new ApiError("Sai hình thức đăng ký cho nội dung này.");
  if (c.isLock) throw new ApiError(`Nội dung "${c.name}" đã khóa danh sách nên không nhận đăng ký.`, 409);
  return c;
}

// POST /events/:id/registrations/individual
export async function registerIndividual(eventId: string, categoryId: string, athleteId: number) {
  await latency();
  const db = getMockDb();
  const c = assertOpenCategory(categoryId, "INDIVIDUAL");
  if (db.regs.some((r) => r.category_id === c.id && r.tttc_athlete_id === athleteId && !r.isDeleted)) throw new ApiError("VĐV đã đăng ký nội dung này.", 409);
  db.regs.push({ id: 90000 + db.regs.length, event_id: eventId, category_id: c.id, tttc_athlete_id: athleteId, status: "PENDING", is_lead: null, parent_id: null, isDeleted: false, deleted_by: null, deleted_reason: null, registered_at: NOW, snapshot: null });
}

// POST /events/:id/registrations/team — the lead's entry owns the members' entries.
export async function registerTeam(eventId: string, categoryId: string, leadId: number, memberIds: number[]) {
  await latency();
  const db = getMockDb();
  const c = assertOpenCategory(categoryId, "TEAM");
  const lead = { id: 91000 + db.regs.length, event_id: eventId, category_id: c.id, tttc_athlete_id: leadId, status: "PENDING" as const, is_lead: true, parent_id: null, children: [] as number[], isDeleted: false, deleted_by: null, deleted_reason: null, registered_at: NOW, snapshot: null };
  db.regs.push(lead);
  memberIds.forEach((id, i) => {
    const m = { id: lead.id + 500 + i, event_id: eventId, category_id: c.id, tttc_athlete_id: id, status: "PENDING" as const, is_lead: false, parent_id: lead.id, isDeleted: false, deleted_by: null, deleted_reason: null, registered_at: NOW, snapshot: null };
    db.regs.push(m);
    lead.children.push(m.id);
  });
}

// DELETE /registrations/:id/cancel — a club withdraws its own pending entry (and the team members).
export async function cancelEntry(id: number) {
  await latency();
  const db = getMockDb();
  const r = db.regs.find((x) => x.id === id);
  if (!r) throw new ApiError("Không tìm thấy hồ sơ.", 404);
  if (r.status !== "PENDING") throw new ApiError("Chỉ hủy được hồ sơ đang chờ duyệt.", 409);
  db.regs = db.regs.filter((x) => x.id !== id && x.parent_id !== id);
}

// GET /units/:unitId/registration-counts — live entries (team = 1) per event, for the competitions list.
export async function countClubEntries(unitId: number): Promise<Record<string, number>> {
  await latency(100);
  const out: Record<string, number> = {};
  getMockDb()
    .regs.filter((r) => r.is_lead !== false && !r.isDeleted && unitOf(r.tttc_athlete_id) === unitId)
    .forEach((r) => (out[r.event_id] = (out[r.event_id] ?? 0) + 1));
  return out;
}
