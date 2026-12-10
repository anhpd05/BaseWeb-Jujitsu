// competition · nội dung thi đấu (hạng mục: hạng cân × lứa tuổi) và loại hình. BE: /admin/events/:id/categories,
// /admin/categories, /admin/disciplines.
import { competition } from "@/lib/http";
import type { BracketState, BracketType, CategoryProgress, CategoryType, Gender } from "@/types/domain";
import { listRegistrations } from "./registrations";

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
  /** BE tính từ hồ sơ đăng ký của giải: a team counts once, removed entries excluded. */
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

export type ApprovedPerson = {
  name: string;
  dob: string | null;
  gender: Gender;
  unit: string;
  color: string;
  role: "Cá nhân" | "Trưởng nhóm" | "Thành viên";
};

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

export type NewCategory = { kg: string; name: string; code: string };

export type BulkCreateResult = {
  created: number;
  failed: { kg: string; name: string; reason: string }[];
};

export type DisciplineInput = {
  code: string;
  name: string;
  shortCode: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
};

/** Một hạng mục như BE trả về (snake_case). Trường đánh dấu "chưa có ở BE" thì BE chưa trả, màn lấy mặc định. */
export interface ICategoryResponse {
  id: number;
  event_id: number;
  name: string;
  code: string;
  discipline_id: number;
  discipline_name: string;
  weight_class: string | null;
  gender: Gender | null;
  age_min: number | null;
  age_max: number | null;
  age_group: string;
  type: CategoryType;
  bracket_type: BracketType;
  max_participants: number | null;
  is_locked: boolean;
  /** Chưa có ở BE (chờ sơ đồ). */
  bracket?: BracketState;
  /** Chưa có ở BE (chờ thi đấu). */
  progress?: CategoryProgress;
  /** Số hồ sơ đăng ký (tổng / đã duyệt / chờ duyệt) do BE trả ở danh sách hạng mục của giải; route khác có thể không có. */
  total?: number;
  approved?: number;
  pending?: number;
}

/** Một loại hình như BE trả về (snake_case). */
interface IDisciplineResponse {
  id: number;
  code: string;
  name: string;
  short_code: string;
  description: string;
  display_order: number;
  is_active: boolean;
  used_by: number;
}

/** Một dòng bị bỏ khi tạo hàng loạt, như BE trả về; reason là mã lỗi. */
interface IBulkFailureResponse {
  weight_class: string | null;
  name: string;
  reason: string;
}

// Mã lỗi của dòng bị bỏ khi tạo hàng loạt → câu hiện trên màn.
const BULK_FAILURE_TEXT: Record<string, string> = {
  CATEGORY_NAME_EXISTS: "Trùng tên nội dung đã có trong giải",
};

/** Đổi hạng mục của BE sang kiểu CategorySummary của màn; trường BE chưa có (sơ đồ, đăng ký) lấy mặc định. */
export const toCategorySummary = (category: ICategoryResponse): CategorySummary => ({
  id: String(category.id),
  eventId: String(category.event_id),
  name: category.name,
  code: category.code,
  // "+94" vẫn ra 94: kg chỉ để so và hiển thị mốc cân, chữ đầy đủ nằm ở weightClass.
  kg: category.weight_class ? parseFloat(category.weight_class) : null,
  weightClass: category.weight_class,
  gender: category.gender,
  ageMin: category.age_min,
  ageMax: category.age_max,
  ageGroup: category.age_group,
  type: category.type,
  bracketType: category.bracket_type,
  maxParticipants: category.max_participants,
  disciplineId: category.discipline_id,
  disciplineName: category.discipline_name,
  isLocked: category.is_locked,
  bracket: category.bracket ?? "none",
  progress: category.progress ?? "none",
  total: category.total ?? 0,
  approved: category.approved ?? 0,
  pending: category.pending ?? 0,
});

// Đổi loại hình của BE sang kiểu DisciplineSummary của màn.
const toDisciplineSummary = (discipline: IDisciplineResponse): DisciplineSummary => ({
  id: discipline.id,
  code: discipline.code,
  name: discipline.name,
  shortCode: discipline.short_code,
  description: discipline.description,
  displayOrder: discipline.display_order,
  isActive: discipline.is_active,
  usedBy: discipline.used_by,
});

/** Mọi hạng mục của giải, BE đã sắp sẵn (loại hình, giới, tuổi, hạng cân theo số). */
export const listCategories = (eventId: string) =>
  competition.get<ICategoryResponse[]>(`/admin/events/${eventId}/categories`).then((categories) => categories.map(toCategorySummary));

export const getCategory = (id: string) => competition.get<ICategoryResponse>(`/admin/categories/${id}`).then(toCategorySummary);

/** Mọi loại hình (cả đang tắt), theo thứ tự hiển thị. */
export const listDisciplines = () =>
  competition.get<IDisciplineResponse[]>("/admin/disciplines").then((disciplines) => disciplines.map(toDisciplineSummary));

/** Mọi người đã duyệt của một hạng mục (thành viên đội nằm ngay dưới trưởng nhóm). Lấy từ danh sách hồ sơ thật của giải
 * (BE chưa có route riêng), chỉ giữ hồ sơ CONFIRMED của đúng hạng mục. */
export async function listApproved(eventId: string, categoryId: string): Promise<ApprovedPerson[]> {
  const registrations = await listRegistrations(eventId);
  return registrations
    .filter((r) => r.status === "CONFIRMED" && r.category.id === categoryId)
    .flatMap((r) => {
      const person = (p: { fullName: string; dob: string | null; gender: Gender }, role: ApprovedPerson["role"]): ApprovedPerson => ({
        name: p.fullName,
        dob: p.dob,
        gender: p.gender,
        unit: r.unit.name,
        color: r.unit.color,
        role,
      });
      return r.isTeam ? [person(r.athlete, "Trưởng nhóm"), ...r.members.map((m) => person(m, "Thành viên"))] : [person(r.athlete, "Cá nhân")];
    });
}

/** A locked category accepts no registration changes. */
export const setCategoryLocked = (categoryId: string, locked: boolean) => competition.post(`/admin/categories/${categoryId}/${locked ? "lock" : "unlock"}`);

/** Sửa hạng mục. BE khóa/mở khóa bằng route riêng nên gọi 2 lần: mở khóa trước khi sửa (đổi loại hình khi đã khóa bị 409),
 * khóa sau khi sửa. */
export async function updateCategory(id: string, input: CategoryInput): Promise<void> {
  if (!input.isLocked) await setCategoryLocked(id, false);
  await competition.patch(`/admin/categories/${id}`, {
    name: input.name,
    discipline_id: input.disciplineId,
    weight_class: input.weightClass || null,
    gender: input.gender,
    type: input.type,
    bracket_type: input.bracketType,
    // 0 ở form nghĩa là không giới hạn; BE nhận số ≥ 1 hoặc null.
    max_participants: input.maxParticipants || null,
    age_min: input.ageMin,
    age_max: input.ageMax,
  });
  if (input.isLocked) await setCategoryLocked(id, true);
}

/** Hides the category (xóa mềm). */
export const deleteCategory = (id: string) => competition.del(`/admin/categories/${id}`);

/** Each row is created separately; duplicates by name are refused. Giới "X" = đồng đội, hỗn hợp (BE: gender null + TEAM). */
export async function createCategories(
  eventId: string,
  spec: {
    disciplineId: number;
    gender: Gender | "X";
    ageMin: number | null;
    ageMax: number | null;
  },
  rows: NewCategory[],
): Promise<BulkCreateResult> {
  const result = await competition.post<{ created: number; failed: IBulkFailureResponse[] }>(`/admin/events/${eventId}/categories/bulk`, {
    discipline_id: spec.disciplineId,
    gender: spec.gender === "X" ? null : spec.gender,
    type: spec.gender === "X" ? "TEAM" : "INDIVIDUAL",
    age_min: spec.ageMin,
    age_max: spec.ageMax,
    rows: rows.map((row) => ({ weight_class: row.kg || null, name: row.name, code: row.code })),
  });
  return {
    created: result.created,
    failed: result.failed.map((failure) => ({
      kg: failure.weight_class ?? "",
      name: failure.name,
      reason: BULK_FAILURE_TEXT[failure.reason] ?? failure.reason,
    })),
  };
}

// Đổi dữ liệu form loại hình sang body của BE.
const toDisciplineBody = (input: DisciplineInput) => ({
  code: input.code,
  name: input.name,
  short_code: input.shortCode,
  description: input.description,
  display_order: input.displayOrder,
  is_active: input.isActive,
});

/** Thêm loại hình (id null) hoặc sửa loại hình; mã trùng thì 409. */
export async function saveDiscipline(id: number | null, input: DisciplineInput): Promise<void> {
  if (id) await competition.patch(`/admin/disciplines/${id}`, toDisciplineBody(input));
  else await competition.post("/admin/disciplines", toDisciplineBody(input));
}

export const setDisciplineActive = (id: number, active: boolean) => competition.patch(`/admin/disciplines/${id}`, { is_active: active });

/** Refused (409 DISCIPLINE_IN_USE) while categories use it: turn it off instead. */
export const deleteDiscipline = (id: number) => competition.del(`/admin/disciplines/${id}`);
