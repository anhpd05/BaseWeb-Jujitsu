import type { RegistrationStatus } from "@/types/domain";
import type { RegistrationDTO } from "@/api/competition/registrations";

export type StatusFilter = RegistrationStatus | "all";

export type RegistrationFilters = {
  athlete: string;
  disciplineId: string;
  kg: string;
  categoryId: string;
  unitId: string;
};

export const EMPTY_FILTERS: RegistrationFilters = { athlete: "", disciplineId: "all", kg: "all", categoryId: "all", unitId: "all" };

export const hasActiveFilters = (f: RegistrationFilters, status: StatusFilter) =>
  status !== "PENDING" || Object.entries(f).some(([k, v]) => v && v !== EMPTY_FILTERS[k as keyof RegistrationFilters]);

// Số ô trong bảng lọc đang khác mặc định (ô tìm tên nằm ngoài bảng lọc nên không đếm); hiện trên nút "Bộ lọc (n)".
export const countActiveFilters = (f: RegistrationFilters) =>
  (Object.keys(EMPTY_FILTERS) as (keyof RegistrationFilters)[]).filter((k) => k !== "athlete" && f[k] !== EMPTY_FILTERS[k]).length;

/** Field filters (everything except the status tab). Name search also matches team members. */
export function applyFilters(rows: RegistrationDTO[], f: RegistrationFilters) {
  const q = f.athlete.trim().toLowerCase();
  return rows.filter((r) => {
    const names = [r.athlete.fullName, ...r.members.map((m) => m.fullName)].join(" ").toLowerCase();
    return (
      (!q || names.includes(q)) &&
      (f.disciplineId === "all" || String(r.category.disciplineId) === f.disciplineId) &&
      (f.kg === "all" || String(r.category.kg) === f.kg) &&
      (f.categoryId === "all" || r.category.id === f.categoryId) &&
      (f.unitId === "all" || String(r.unit.id) === f.unitId)
    );
  });
}
