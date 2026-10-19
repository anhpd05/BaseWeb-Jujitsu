import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import type { Gender, UnitStatus } from "@/types/domain";

export type Club = {
  id: number;
  name: string;
  shortName: string;
  email: string;
  city: string;
  contactName: string;
  contactPhone: string;
  color: string;
  status: UnitStatus;
  activeAthletes: number;
};

export type ClubInput = { name: string; shortName: string; city: string; contactName: string; contactPhone: string; email?: string };

export type ClubAthlete = { id: number; name: string; gender: Gender; dob: string | null; cccd: string; isActive: boolean };

const EMAIL = /^\S+@\S+\.\S+$/;

function findUnit(id: number) {
  const u = getMockDb().units.find((x) => x.id === id);
  if (!u) throw new ApiError("Không tìm thấy đơn vị.", 404);
  return u;
}

// GET /units
export async function listClubs(): Promise<Club[]> {
  await latency(120);
  const db = getMockDb();
  return db.units.map((u) => ({
    id: u.id,
    name: u.name,
    shortName: u.short_name,
    email: u.email,
    city: u.city,
    contactName: u.contact_name,
    contactPhone: u.contact_phone,
    color: u.color,
    status: u.status,
    activeAthletes: db.athletes.filter((a) => a.unit_id === u.id && a.is_active).length,
  }));
}

// GET /units/:id/athletes
export async function listClubAthletes(unitId: number): Promise<ClubAthlete[]> {
  await latency(120);
  return getMockDb()
    .athletes.filter((a) => a.unit_id === unitId)
    .map((a) => ({ id: a.id, name: a.full_name, gender: a.gender, dob: a.dob, cccd: a.cccd, isActive: a.is_active }));
}

// POST /units (creates the login account too) | PUT /units/:id
export async function saveClub(id: number | null, input: ClubInput) {
  await latency();
  const db = getMockDb();
  if (!input.name.trim()) throw new ApiError("Nhập tên đơn vị.");
  const data = { name: input.name.trim(), short_name: input.shortName, city: input.city, contact_phone: input.contactPhone, contact_name: input.contactName };
  if (id) return void Object.assign(findUnit(id), data);
  if (!EMAIL.test(input.email ?? "")) throw new ApiError("Nhập email đăng nhập hợp lệ.");
  db.units.push({ id: 1009 + db.units.length, email: input.email!, status: "ACTIVE", color: "#3D3830", logo_url: null, ...data });
}

// PUT /units/:id/email — login emails are unique across units.
export async function changeClubEmail(id: number, email: string) {
  await latency();
  if (!EMAIL.test(email)) throw new ApiError("Email chưa đúng định dạng, ví dụ: ten.donvi@vimma.vn");
  const dup = getMockDb().units.find((x) => x.id !== id && x.email.toLowerCase() === email.toLowerCase());
  if (dup) throw new ApiError(`Máy chủ từ chối: email này đang là tài khoản của ${dup.name}. Dùng email khác.`, 409);
  findUnit(id).email = email;
}

// POST /units/:id/reset-password — returns a one-time temporary password.
export async function resetClubPassword(id: number): Promise<string> {
  await latency();
  findUnit(id);
  return `Tmp-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.floor(1000 + Math.random() * 8999)}`;
}

// POST /units/:id/lock | /unlock
export async function setClubLocked(id: number, locked: boolean) {
  await latency();
  findUnit(id).status = locked ? "LOCKED" : "ACTIVE";
}

// DELETE /units/:id
export async function deleteClub(id: number) {
  await latency();
  const db = getMockDb();
  db.units = db.units.filter((x) => x.id !== id);
}
