import type { CategorySummary, DisciplineSummary, ApprovedPerson, CategoryInput, NewCategory, BulkCreateResult, DisciplineInput } from "@/api/competition/categories";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";
import { ageGroupOf } from "./engine";
import type { BracketState, BracketType, Category, CategoryProgress, CategoryType, Gender, MockData } from "@/types/domain";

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
  const c = getCompetitionDb().cats.find((x) => x.id === id);
  if (!c) throw new HttpError("Không tìm thấy nội dung.", 404);
  return c;
}

// GET /events/:id/categories
export async function listCategories(eventId: string): Promise<CategorySummary[]> {
  const db = getCompetitionDb();
  return db.cats.filter((c) => c.event_id === eventId && !c.hidden).map((c) => toCategorySummary(db, c));
}

// GET /disciplines
async function listDisciplines(): Promise<DisciplineSummary[]> {
  const db = getCompetitionDb();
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

// GET /categories/:id/approved — every approved person (team members listed under their lead).
async function listApproved(categoryId: string): Promise<ApprovedPerson[]> {
  const db = getCompetitionDb();
  const c = findCategory(categoryId);
  return db.regs
    .filter((r) => r.category_id === c.id && r.status === "CONFIRMED" && !r.isDeleted)
    .map((r) => {
      const a = {
        ...db.athletes.find((x) => x.id === r.tttc_athlete_id)!,
        ...(r.snapshot ?? {}),
      };
      const u = db.units.find((x) => x.id === a.unit_id)!;
      return {
        name: a.full_name,
        dob: a.dob,
        gender: a.gender,
        unit: u.name,
        color: u.color,
        role: c.type === "TEAM" ? (r.is_lead === false ? "Thành viên" : "Trưởng nhóm") : "Cá nhân",
      };
    });
}

// POST /categories/:id/lock | /unlock — a locked category accepts no registration changes from clubs.
async function setCategoryLocked(categoryId: string, locked: boolean) {
  findCategory(categoryId).isLock = locked;
}

// PUT /categories/:id
async function updateCategory(id: string, input: CategoryInput) {
  if (!input.name.trim()) throw new HttpError("Tên hiển thị không được trống.");
  const db = getCompetitionDb();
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
async function deleteCategory(id: string) {
  findCategory(id).hidden = true;
}

// POST /events/:id/categories/bulk — each row is created separately; duplicates by name are refused.
async function createCategories(
  eventId: string,
  spec: {
    disciplineId: number;
    gender: Gender | "X";
    ageMin: number | null;
    ageMax: number | null;
  },
  rows: NewCategory[],
): Promise<BulkCreateResult> {
  const db = getCompetitionDb();
  const d = db.disciplines.find((x) => x.id === spec.disciplineId)!;
  const existing = db.cats.filter((c) => c.event_id === eventId && !c.hidden).map((c) => c.name.toLowerCase());
  const failed: BulkCreateResult["failed"] = [];
  let created = 0;
  rows.forEach((r, i) => {
    if (existing.includes(r.name.toLowerCase()))
      return failed.push({
        kg: r.kg,
        name: r.name,
        reason: "Trùng tên nội dung đã có trong giải",
      });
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

// POST /disciplines | PUT /disciplines/:id
async function saveDiscipline(id: number | null, input: DisciplineInput) {
  if (!input.code.trim() || !input.name.trim()) throw new HttpError("Cần nhập Code và Tên tiếng Việt.");
  const db = getCompetitionDb();
  const data = {
    code: input.code.trim().toUpperCase(),
    name_vi: input.name.trim(),
    short_code: input.shortCode,
    description: input.description,
    display_order: input.displayOrder || 99,
    is_active: input.isActive,
  };
  const d = id ? db.disciplines.find((x) => x.id === id) : undefined;
  if (d) Object.assign(d, data);
  else db.disciplines.push({ id: Date.now() % 100000, ...data });
}

// PATCH /disciplines/:id { is_active }
async function setDisciplineActive(id: number, active: boolean) {
  const d = getCompetitionDb().disciplines.find((x) => x.id === id);
  if (d) d.is_active = active;
}

// DELETE /disciplines/:id
async function deleteDiscipline(id: number) {
  const db = getCompetitionDb();
  db.disciplines = db.disciplines.filter((x) => x.id !== id);
}

// GET /categories/:id
async function getCategory(id: string): Promise<CategorySummary> {
  return toCategorySummary(getCompetitionDb(), findCategory(id));
}

export const categoryRoutes = [
  route("GET /events/:id/categories", ({ params }) => listCategories(params.id)),
  route("POST /events/:id/categories/bulk", ({ params, body }) => createCategories(params.id, body.spec, body.rows)),
  route("GET /categories/:id", ({ params }) => getCategory(params.id)),
  route("PUT /categories/:id", ({ params, body }) => updateCategory(params.id, body)),
  route("DELETE /categories/:id", ({ params }) => deleteCategory(params.id)),
  route("GET /categories/:id/approved", ({ params }) => listApproved(params.id)),
  route("POST /categories/:id/lock", ({ params }) => setCategoryLocked(params.id, true)),
  route("POST /categories/:id/unlock", ({ params }) => setCategoryLocked(params.id, false)),
  route("GET /disciplines", () => listDisciplines()),
  route("POST /disciplines", ({ body }) => saveDiscipline(null, body)),
  route("PUT /disciplines/:id", ({ params, body }) => saveDiscipline(+params.id, body)),
  route("PATCH /disciplines/:id", ({ params, body }) => setDisciplineActive(+params.id, body.isActive)),
  route("DELETE /disciplines/:id", ({ params }) => deleteDiscipline(+params.id)),
];
