// competition · nội dung thi đấu (hạng cân) và loại hình.
import { competition } from "@/api/gateway";
import type { BracketState, BracketType, CategoryProgress, CategoryType, Gender } from "@/types/domain";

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

export const listCategories = (eventId: string) => competition.get<CategorySummary[]>(`/events/${eventId}/categories`);

export const getCategory = (id: string) => competition.get<CategorySummary>(`/categories/${id}`);

export const listDisciplines = () => competition.get<DisciplineSummary[]>("/disciplines");

/** Every approved person (team members listed under their lead). */
export const listApproved = (categoryId: string) => competition.get<ApprovedPerson[]>(`/categories/${categoryId}/approved`);

/** A locked category accepts no registration changes. */
export const setCategoryLocked = (categoryId: string, locked: boolean) => competition.post(`/categories/${categoryId}/${locked ? "lock" : "unlock"}`);

export const updateCategory = (id: string, input: CategoryInput) => competition.put(`/categories/${id}`, input);

/** Hides the category; its entries, bracket and results are kept. */
export const deleteCategory = (id: string) => competition.del(`/categories/${id}`);

/** Each row is created separately; duplicates by name are refused. */
export const createCategories = (
  eventId: string,
  spec: {
    disciplineId: number;
    gender: Gender | "X";
    ageMin: number | null;
    ageMax: number | null;
  },
  rows: NewCategory[],
) =>
  competition.post<BulkCreateResult>(`/events/${eventId}/categories/bulk`, {
    spec,
    rows,
  });

export const saveDiscipline = (id: number | null, input: DisciplineInput) => (id ? competition.put(`/disciplines/${id}`, input) : competition.post("/disciplines", input));

export const setDisciplineActive = (id: number, active: boolean) => competition.patch(`/disciplines/${id}`, { isActive: active });

export const deleteDiscipline = (id: number) => competition.del(`/disciplines/${id}`);
