// competition · kết quả chính thức: bục trao giải từng nội dung và bảng tổng sắp theo CLB.
import { competition } from "@/lib/http";
import type { Gender } from "@/types/domain";

export type Medalist = {
  /** Id hồ sơ đăng ký của người nhận, để khớp với dòng VĐV trong sơ đồ. */
  registrationId: number;
  name: string;
  unit: string;
  unitId: number;
  year: string;
};

export type Podium = {
  categoryId: string;
  name: string;
  disciplineId: number;
  disciplineName: string;
  gender: Gender | null;
  ageGroup: string;
  roundRobin: boolean;
  /** null: BTC không trao ô này (điều chỉnh huy chương), người khác không được đôn lên. */
  gold: Medalist | null;
  silver: Medalist | null;
  bronze: Medalist[];
};

export type MedalTallyRow = {
  unitId: number;
  name: string;
  shortName: string;
  color: string;
  gold: number;
  silver: number;
  bronze: number;
  total: number;
};

export type Results = {
  categoryCount: number;
  podiums: Podium[];
  tally: MedalTallyRow[];
  /** Team categories: the API cannot compute medals for them yet. */
  unsupported: { name: string; why: string }[];
  /** Categories with walkover results, which BTC should review medals for. */
  walkovers: { categoryId: string; category: string; count: number }[];
};

// Thân trả về của BE (GET /admin/events/:eventId/results), tên trường dạng snake_case.
type IMedalistResponse = { registration_id: number; name: string; unit: string; unit_id: number; year: string };

export type IResultsResponse = {
  category_count: number;
  podiums: {
    category_id: number;
    name: string;
    discipline_id: number;
    discipline_name: string;
    gender: Gender | null;
    age_group: string;
    round_robin: boolean;
    gold: IMedalistResponse | null;
    silver: IMedalistResponse | null;
    bronze: IMedalistResponse[];
  }[];
  tally: {
    unit_id: number;
    name: string;
    short_name: string;
    color: string;
    gold: number;
    silver: number;
    bronze: number;
    total: number;
  }[];
  unsupported: { name: string; why: string }[];
  walkovers: { category_id: number; category: string; count: number }[];
};

const toMedalist = (m: IMedalistResponse): Medalist => ({ registrationId: m.registration_id, name: m.name, unit: m.unit, unitId: m.unit_id, year: m.year });
const toMedalistOrNull = (m: IMedalistResponse | null) => (m ? toMedalist(m) : null);

export const toResults = (r: IResultsResponse): Results => ({
  categoryCount: r.category_count,
  podiums: r.podiums.map((p) => ({
    categoryId: String(p.category_id),
    name: p.name,
    disciplineId: p.discipline_id,
    disciplineName: p.discipline_name,
    gender: p.gender,
    ageGroup: p.age_group,
    roundRobin: p.round_robin,
    gold: toMedalistOrNull(p.gold),
    silver: toMedalistOrNull(p.silver),
    bronze: p.bronze.map(toMedalist),
  })),
  tally: r.tally.map((t) => ({
    unitId: t.unit_id,
    name: t.name,
    shortName: t.short_name,
    color: t.color,
    gold: t.gold,
    silver: t.silver,
    bronze: t.bronze,
    total: t.total,
  })),
  unsupported: r.unsupported,
  walkovers: r.walkovers.map((w) => ({ categoryId: String(w.category_id), category: w.category, count: w.count })),
});

/** Podiums of finished categories and the medal table by club. */
export const getResults = (eventId: string) =>
  competition.get<IResultsResponse>(`/admin/events/${eventId}/results`).then(toResults);
