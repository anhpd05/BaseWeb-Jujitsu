import { NOW } from "@/lib/clock";
import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import type { Gender } from "@/types/domain";

// ---------- response shapes ----------

/** A club's own athlete record ("hồ sơ gốc"), not an event registration. */
export type AthleteDTO = {
  id: number;
  unitId: number;
  fullName: string;
  gender: Gender;
  dob: string | null;
  cccd: string;
  /** Image URL, or a non-URL marker when the server has an image but no preview. */
  cccdFront: string | null;
  cccdBack: string | null;
  avatar: string | null;
  isActive: boolean;
  createdAt: string;
};

export type AthleteInput = Omit<AthleteDTO, "id" | "unitId" | "createdAt">;

// ---------- endpoints ----------

// GET /units/:id/athletes — newest first.
export async function listAthletes(unitId: number): Promise<AthleteDTO[]> {
  await latency(120);
  return getMockDb()
    .athletes.filter((a) => a.unit_id === unitId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .map((a) => ({
      id: a.id,
      unitId: a.unit_id,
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
export async function saveAthlete(unitId: number, id: number | null, input: AthleteInput): Promise<number> {
  await latency();
  if (!input.fullName.trim()) throw new ApiError("Nhập họ tên VĐV.");
  const db = getMockDb();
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
    if (!a) throw new ApiError("Không tìm thấy VĐV.", 404);
    Object.assign(a, data);
    return id;
  }
  const newId = 2401 + db.athletes.length + 50;
  db.athletes.push({ id: newId, unit_id: unitId, created_at: NOW, ...data });
  return newId;
}

// DELETE /athletes/:id — removes the club's athlete record (not an event registration).
export async function deleteAthlete(id: number) {
  await latency();
  const db = getMockDb();
  db.athletes = db.athletes.filter((x) => x.id !== id);
}
