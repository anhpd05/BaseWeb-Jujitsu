import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import { ensureReferees } from "@/mocks/referees";

export type Club = {
  id: number;
  name: string;
  shortName: string;
  /** Optional contact email (not a login). Empty when unknown. */
  email: string;
  city: string;
  contactName: string;
  contactPhone: string;
  color: string;
  activeAthletes: number;
};

export type ClubInput = { name: string; shortName: string; city: string; contactName: string; contactPhone: string; email: string };

const EMAIL = /^\S+@\S+\.\S+$/;

function findUnit(id: number) {
  const u = getMockDb().units.find((x) => x.id === id);
  if (!u) throw new ApiError("Không tìm thấy CLB.", 404);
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
    activeAthletes: db.athletes.filter((a) => a.unit_id === u.id && a.is_active).length,
  }));
}

// POST /units | PUT /units/:id
export async function saveClub(id: number | null, input: ClubInput) {
  await latency();
  const db = getMockDb();
  if (!input.name.trim()) throw new ApiError("Nhập tên CLB.");
  const email = input.email.trim();
  if (email && !EMAIL.test(email)) throw new ApiError("Email liên hệ chưa đúng định dạng, ví dụ: ten.clb@example.vn");
  const data = { name: input.name.trim(), short_name: input.shortName, city: input.city, contact_phone: input.contactPhone, contact_name: input.contactName, email };
  if (id) return void Object.assign(findUnit(id), data);
  db.units.push({ id: Math.max(1000, ...db.units.map((u) => u.id)) + 1, color: "#3D3830", logo_url: null, ...data });
}

// DELETE /units/:id — a club still referenced by athlete or referee records cannot be deleted (their lookups need the club).
export async function deleteClub(id: number) {
  await latency();
  const db = getMockDb();
  ensureReferees(db);
  if (db.athletes.some((a) => a.unit_id === id)) throw new ApiError("CLB còn hồ sơ VĐV nên không xóa được.", 409);
  if (db.refCatalog!.some((r) => r.unit_id === id)) throw new ApiError("CLB còn hồ sơ trọng tài nên không xóa được.", 409);
  db.units = db.units.filter((x) => x.id !== id);
}
