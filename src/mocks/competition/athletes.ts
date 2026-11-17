import type { AthleteDTO, AthleteInput } from "@/api/competition/athletes";
import { NOW } from "@/lib/clock";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";
import type { Gender } from "@/types/domain";

// ---------- response shapes ----------

// ---------- endpoints ----------

// GET /athletes?unitId= — every club's athletes, or one club's when `unitId` is given. Newest first.
async function listAthletes(unitId?: number): Promise<AthleteDTO[]> {
  const db = getCompetitionDb();
  return db.athletes
    .filter((a) => unitId === undefined || a.unit_id === unitId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((a) => ({
      id: a.id,
      unitId: a.unit_id,
      unitName: db.units.find((u) => u.id === a.unit_id)?.name ?? "",
      fullName: a.full_name,
      gender: a.gender,
      dob: a.dob,
      cccd: a.cccd,
      cccdFront: a.cccd_front_url,
      cccdBack: a.cccd_back_url,
      avatar: a.avatar_url,
      isActive: a.is_active,
      createdAt: a.created_at,
    }));
}

// POST /units/:id/athletes | PUT /athletes/:id — returns the athlete id.
async function saveAthlete(unitId: number, id: number | null, input: AthleteInput): Promise<number> {
  if (!input.fullName.trim()) throw new HttpError("Nhập họ tên VĐV.");
  const db = getCompetitionDb();
  const data = {
    full_name: input.fullName.trim(),
    dob: input.dob || null,
    gender: input.gender,
    cccd: input.cccd,
    cccd_front_url: input.cccdFront,
    cccd_back_url: input.cccdBack,
    avatar_url: input.avatar,
    is_active: input.isActive,
  };
  if (id) {
    const a = db.athletes.find((x) => x.id === id);
    if (!a) throw new HttpError("Không tìm thấy VĐV.", 404);
    Object.assign(a, data);
    return id;
  }
  if (!db.units.some((u) => u.id === unitId)) throw new HttpError("Chọn CLB cho VĐV.");
  const newId = 2401 + db.athletes.length + 50;
  db.athletes.push({ id: newId, unit_id: unitId, created_at: NOW, ...data });
  return newId;
}

// DELETE /athletes/:id — removes the master record. Registrations (removed ones included) read the master record,
// so an athlete that has any registration cannot be deleted; set it inactive instead.
async function deleteAthlete(id: number) {
  const db = getCompetitionDb();
  if (db.regs.some((r) => r.tttc_athlete_id === id))
    throw new HttpError("VĐV đã có hồ sơ đăng ký giải (kể cả hồ sơ đã bị gỡ) nên không xóa được. Chuyển VĐV sang Ngừng hoạt động.", 409);
  db.athletes = db.athletes.filter((x) => x.id !== id);
}

export const athleteRoutes = [
  route("GET /athletes", ({ query }) => listAthletes(query.get("unitId") ? +query.get("unitId")! : undefined)),
  route("POST /units/:id/athletes", ({ params, body }) => saveAthlete(+params.id, null, body)),
  route("PUT /athletes/:id", ({ params, body }) => saveAthlete(0, +params.id, body)),
  route("DELETE /athletes/:id", ({ params }) => deleteAthlete(+params.id)),
];
