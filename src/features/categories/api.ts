import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import { ageGroupOf } from "@/mocks/engine";

export { ageGroupOf };
import type { BracketState, BracketType, Category, CategoryProgress, CategoryType, Gender, MockData } from "@/types/domain";

export type CategorySummary = {
  id: string;
  eventId: string;
  name: string;
  code: string;
  kg: number | null;
  weightClass: string | null;
  gender: Gender | null;
  ageMin: number | null;
  ageMax: number | null;
  /** "O18", "U16"… or a free range. */
  ageGroup: string;
  type: CategoryType;
  bracketType: BracketType;
  maxParticipants: number | null;
  disciplineId: number;
  disciplineName: string;
  isLocked: boolean;
  bracket: BracketState;
  progress: CategoryProgress;
  /** Entries (a team counts once), removed entries excluded. */
  total: number;
  approved: number;
  pending: number;
};

export type DisciplineSummary = {
  id: number;
  code: string;
  name: string;
  shortCode: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
  /** Visible categories (all events) using it. */
  usedBy: number;
};

export function toCategorySummary(db: MockData, c: Category): CategorySummary {
  const regs = db.regs.filter((r) => r.category_id === c.id && r.is_lead !== false && !r.isDeleted);
  return {
    id: c.id,
    eventId: c.event_id,
    name: c.name,
    code: c.code,
    kg: c.kg,
    weightClass: c.weight_class,
    gender: c.gender,
    ageMin: c.age_min,
    ageMax: c.age_max,
    ageGroup: ageGroupOf(db, c),
    type: c.type,
    bracketType: c.bracket_type,
    maxParticipants: c.max_participants,
    disciplineId: c.discipline_id,
    disciplineName: c.discipline.name_vi,
    isLocked: c.isLock,
    bracket: c.bracket,
    progress: c.progress,
    total: regs.length,
    approved: regs.filter((r) => r.status === "CONFIRMED").length,
    pending: regs.filter((r) => r.status === "PENDING").length,
  };
}

export function findCategory(id: string) {
  const c = getMockDb().cats.find((x) => x.id === id);
  if (!c) throw new ApiError("Không tìm thấy nội dung.", 404);
  return c;
}

// GET /events/:id/categories
export async function listCategories(eventId: string): Promise<CategorySummary[]> {
  await latency(120);
  const db = getMockDb();
  return db.cats.filter((c) => c.event_id === eventId && !c.hidden).map((c) => toCategorySummary(db, c));
}

// GET /disciplines
export async function listDisciplines(): Promise<DisciplineSummary[]> {
  await latency(80);
  const db = getMockDb();
  return [...db.disciplines]
    .sort((a, b) => a.display_order - b.display_order)
    .map((d) => ({
      id: d.id,
      code: d.code,
      name: d.name_vi,
      shortCode: d.short_code,
      description: d.description,
      displayOrder: d.display_order,
      isActive: d.is_active,
      usedBy: db.cats.filter((c) => c.discipline_id === d.id && !c.hidden).length,
    }));
}

export type ApprovedPerson = { name: string; dob: string | null; gender: Gender; unit: string; color: string; role: "Cá nhân" | "Trưởng nhóm" | "Thành viên" };

// GET /categories/:id/approved — every approved person (team members listed under their lead).
export async function listApproved(categoryId: string): Promise<ApprovedPerson[]> {
  await latency(120);
  const db = getMockDb();
  const c = findCategory(categoryId);
  return db.regs
    .filter((r) => r.category_id === c.id && r.status === "CONFIRMED" && !r.isDeleted)
    .map((r) => {
      const a = { ...db.athletes.find((x) => x.id === r.tttc_athlete_id)!, ...(r.snapshot ?? {}) };
      const u = db.units.find((x) => x.id === a.unit_id)!;
      return { name: a.full_name, dob: a.dob, gender: a.gender, unit: u.name, color: u.color, role: c.type === "TEAM" ? (r.is_lead === false ? "Thành viên" : "Trưởng nhóm") : "Cá nhân" };
    });
}

// POST /categories/:id/lock | /unlock — a locked category accepts no registration changes from clubs.
export async function setCategoryLocked(categoryId: string, locked: boolean) {
  await latency();
  findCategory(categoryId).isLock = locked;
}

export type CategoryInput = {
  name: string;
  disciplineId: number;
  weightClass: string;
  gender: Gender | null;
  type: CategoryType;
  bracketType: BracketType;
  maxParticipants: number | null;
  ageMin: number | null;
  ageMax: number | null;
  isLocked: boolean;
};

// PUT /categories/:id
export async function updateCategory(id: string, input: CategoryInput) {
  await latency();
  if (!input.name.trim()) throw new ApiError("Tên hiển thị không được trống.");
  const db = getMockDb();
  const c = findCategory(id);
  Object.assign(c, {
    name: input.name.trim(),
    discipline_id: input.disciplineId,
    discipline: db.disciplines.find((d) => d.id === input.disciplineId)!,
    weight_class: input.weightClass || null,
    kg: input.weightClass ? +input.weightClass || c.kg : null,
    gender: input.gender,
    type: input.type,
    bracket_type: input.bracketType,
    max_participants: input.maxParticipants,
    age_min: input.ageMin,
    age_max: input.ageMax,
    isLock: input.isLocked,
  });
}

// DELETE /categories/:id — hides the category; its entries, bracket and results are kept.
export async function deleteCategory(id: string) {
  await latency();
  findCategory(id).hidden = true;
}

export type NewCategory = { kg: string; name: string; code: string };
export type BulkCreateResult = { created: number; failed: { kg: string; name: string; reason: string }[] };

// POST /events/:id/categories/bulk — each row is created separately; duplicates by name are refused.
export async function createCategories(
  eventId: string,
  spec: { disciplineId: number; gender: Gender | "X"; ageMin: number | null; ageMax: number | null },
  rows: NewCategory[],
): Promise<BulkCreateResult> {
  await latency();
  const db = getMockDb();
  const d = db.disciplines.find((x) => x.id === spec.disciplineId)!;
  const existing = db.cats.filter((c) => c.event_id === eventId && !c.hidden).map((c) => c.name.toLowerCase());
  const failed: BulkCreateResult["failed"] = [];
  let created = 0;
  rows.forEach((r, i) => {
    if (existing.includes(r.name.toLowerCase())) return failed.push({ kg: r.kg, name: r.name, reason: "Trùng tên nội dung đã có trong giải" });
    db.cats.push({
      id: `n${(Date.now() % 1e6) + i}`,
      event_id: eventId,
      discipline_id: d.id,
      discipline: d,
      gender: spec.gender === "X" ? null : spec.gender,
      kg: r.kg ? parseFloat(r.kg) : null,
      weight_class: r.kg || null,
      age_min: spec.ageMin,
      age_max: spec.ageMax,
      type: spec.gender === "X" ? "TEAM" : "INDIVIDUAL",
      bracket_type: "SINGLE_ELIMINATION",
      max_participants: 0,
      isLock: false,
      bracket: "none",
      progress: "none",
      nRegs: 0,
      order: 50 + db.cats.length,
      name: r.name,
      code: r.code,
      hidden: false,
    });
    created++;
  });
  return { created, failed };
}

export type DisciplineInput = { code: string; name: string; shortCode: string; description: string; displayOrder: number; isActive: boolean };

// POST /disciplines | PUT /disciplines/:id
export async function saveDiscipline(id: number | null, input: DisciplineInput) {
  await latency();
  if (!input.code.trim() || !input.name.trim()) throw new ApiError("Cần nhập Code và Tên tiếng Việt.");
  const db = getMockDb();
  const data = { code: input.code.trim().toUpperCase(), name_vi: input.name.trim(), short_code: input.shortCode, description: input.description, display_order: input.displayOrder || 99, is_active: input.isActive };
  const d = id ? db.disciplines.find((x) => x.id === id) : undefined;
  if (d) Object.assign(d, data);
  else db.disciplines.push({ id: Date.now() % 100000, ...data });
}

// PATCH /disciplines/:id { is_active }
export async function setDisciplineActive(id: number, active: boolean) {
  await latency(200);
  const d = getMockDb().disciplines.find((x) => x.id === id);
  if (d) d.is_active = active;
}

// DELETE /disciplines/:id
export async function deleteDiscipline(id: number) {
  await latency();
  const db = getMockDb();
  db.disciplines = db.disciplines.filter((x) => x.id !== id);
}

// GET /categories/:id
export async function getCategory(id: string): Promise<CategorySummary> {
  await latency(80);
  return toCategorySummary(getMockDb(), findCategory(id));
}
