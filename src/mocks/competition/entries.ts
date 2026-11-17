import type { ClubEntryDTO, AthleteEntryDTO } from "@/api/competition/entries";
import { NOW } from "@/lib/clock";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";
import type { RegistrationStatus } from "@/types/domain";
import { toDTO } from "./registrations";

// BTC enters registrations on behalf of a club: these calls are scoped to one unit's entries.

const unitOf = (athleteId: number) => getCompetitionDb().athletes.find((a) => a.id === athleteId)!.unit_id;

// GET /events/:id/units/:unitId/registrations — one row per entry (team = lead row), newest first, removed ones included.
async function listClubEntries(eventId: string, unitId: number): Promise<ClubEntryDTO[]> {
  const db = getCompetitionDb();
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
async function listAthleteEntries(eventId: string, unitId: number): Promise<AthleteEntryDTO[]> {
  const db = getCompetitionDb();
  return db.regs
    .filter((r) => r.event_id === eventId && unitOf(r.tttc_athlete_id) === unitId)
    .map((r) => {
      const c = db.cats.find((x) => x.id === r.category_id)!;
      return {
        registrationId: r.id,
        athleteId: r.tttc_athlete_id,
        categoryId: c.id,
        categoryName: c.name,
        status: r.status,
        removed: r.isDeleted,
        isLead: r.is_lead,
        isTeamCategory: c.type === "TEAM",
      };
    });
}

function assertOpenCategory(categoryId: string, type: "INDIVIDUAL" | "TEAM") {
  const c = getCompetitionDb().cats.find((x) => x.id === categoryId);
  if (!c) throw new HttpError("Không tìm thấy nội dung.", 404);
  if (c.type !== type) throw new HttpError("Sai hình thức đăng ký cho nội dung này.");
  if (c.isLock) throw new HttpError(`Nội dung "${c.name}" đã khóa danh sách nên không nhận đăng ký.`, 409);
  return c;
}

// POST /events/:id/registrations/individual
async function registerIndividual(eventId: string, categoryId: string, athleteId: number) {
  const db = getCompetitionDb();
  const c = assertOpenCategory(categoryId, "INDIVIDUAL");
  if (db.regs.some((r) => r.category_id === c.id && r.tttc_athlete_id === athleteId && !r.isDeleted)) throw new HttpError("VĐV đã đăng ký nội dung này.", 409);
  db.regs.push({
    id: 90000 + db.regs.length,
    event_id: eventId,
    category_id: c.id,
    tttc_athlete_id: athleteId,
    status: "PENDING",
    is_lead: null,
    parent_id: null,
    isDeleted: false,
    deleted_by: null,
    deleted_reason: null,
    registered_at: NOW,
    snapshot: null,
  });
}

// POST /events/:id/registrations/team — the lead's entry owns the members' entries.
async function registerTeam(eventId: string, categoryId: string, leadId: number, memberIds: number[]) {
  const db = getCompetitionDb();
  const c = assertOpenCategory(categoryId, "TEAM");
  const lead = {
    id: 91000 + db.regs.length,
    event_id: eventId,
    category_id: c.id,
    tttc_athlete_id: leadId,
    status: "PENDING" as const,
    is_lead: true,
    parent_id: null,
    children: [] as number[],
    isDeleted: false,
    deleted_by: null,
    deleted_reason: null,
    registered_at: NOW,
    snapshot: null,
  };
  db.regs.push(lead);
  memberIds.forEach((id, i) => {
    const m = {
      id: lead.id + 500 + i,
      event_id: eventId,
      category_id: c.id,
      tttc_athlete_id: id,
      status: "PENDING" as const,
      is_lead: false,
      parent_id: lead.id,
      isDeleted: false,
      deleted_by: null,
      deleted_reason: null,
      registered_at: NOW,
      snapshot: null,
    };
    db.regs.push(m);
    lead.children.push(m.id);
  });
}

// DELETE /registrations/:id/cancel — BTC withdraws a pending entry it entered (and the team members).
async function cancelEntry(id: number) {
  const db = getCompetitionDb();
  const r = db.regs.find((x) => x.id === id);
  if (!r) throw new HttpError("Không tìm thấy hồ sơ.", 404);
  if (r.status !== "PENDING") throw new HttpError("Chỉ hủy được hồ sơ đang chờ duyệt.", 409);
  db.regs = db.regs.filter((x) => x.id !== id && x.parent_id !== id);
}

export const entryRoutes = [
  route("GET /events/:id/units/:unitId/registrations", ({ params }) => listClubEntries(params.id, +params.unitId)),
  route("GET /events/:id/units/:unitId/athlete-entries", ({ params }) => listAthleteEntries(params.id, +params.unitId)),
  route("POST /events/:id/registrations/individual", ({ params, body }) => registerIndividual(params.id, body.categoryId, body.athleteId)),
  route("POST /events/:id/registrations/team", ({ params, body }) => registerTeam(params.id, body.categoryId, body.leadId, body.memberIds)),
  route("DELETE /registrations/:id/cancel", ({ params }) => cancelEntry(+params.id)),
];
