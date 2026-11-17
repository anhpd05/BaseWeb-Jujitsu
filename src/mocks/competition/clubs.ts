import type { Club, ClubInput } from "@/api/competition/clubs";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";
import { ensureReferees } from "./referee-seed";

const EMAIL = /^\S+@\S+\.\S+$/;

function findUnit(id: number) {
  const u = getCompetitionDb().units.find((x) => x.id === id);
  if (!u) throw new HttpError("Không tìm thấy CLB.", 404);
  return u;
}

// GET /units
async function listClubs(): Promise<Club[]> {
  const db = getCompetitionDb();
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
async function saveClub(id: number | null, input: ClubInput) {
  const db = getCompetitionDb();
  if (!input.name.trim()) throw new HttpError("Nhập tên CLB.");
  const email = input.email.trim();
  if (email && !EMAIL.test(email)) throw new HttpError("Email liên hệ chưa đúng định dạng, ví dụ: ten.clb@example.vn");
  const data = {
    name: input.name.trim(),
    short_name: input.shortName,
    city: input.city,
    contact_phone: input.contactPhone,
    contact_name: input.contactName,
    email,
  };
  if (id) return void Object.assign(findUnit(id), data);
  db.units.push({
    id: Math.max(1000, ...db.units.map((u) => u.id)) + 1,
    color: "#3D3830",
    logo_url: null,
    ...data,
  });
}

// DELETE /units/:id — a club still referenced by athlete or referee records cannot be deleted (their lookups need the club).
async function deleteClub(id: number) {
  const db = getCompetitionDb();
  ensureReferees(db);
  if (db.athletes.some((a) => a.unit_id === id)) throw new HttpError("CLB còn hồ sơ VĐV nên không xóa được.", 409);
  if (db.refCatalog!.some((r) => r.unit_id === id)) throw new HttpError("CLB còn hồ sơ trọng tài nên không xóa được.", 409);
  db.units = db.units.filter((x) => x.id !== id);
}

export const clubRoutes = [
  route("GET /units", () => listClubs()),
  route("POST /units", ({ body }) => saveClub(null, body)),
  route("PUT /units/:id", ({ params, body }) => saveClub(+params.id, body)),
  route("DELETE /units/:id", ({ params }) => deleteClub(+params.id)),
];
