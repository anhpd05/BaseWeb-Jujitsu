// competition · kết quả chính thức: bục trao giải từng nội dung và bảng tổng sắp theo CLB.
import { competition } from "@/lib/http";
import type { Gender } from "@/types/domain";

export type Medalist = {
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
  gold: Medalist;
  silver: Medalist;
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

// Kết quả BE trả (snake_case, id là số).
interface IMedalistWire {
  name: string;
  unit: string;
  unit_id: number;
  year: string;
}
interface IResultsWire {
  category_count: number;
  podiums: {
    category_id: number;
    name: string;
    discipline_id: number;
    discipline_name: string;
    gender: Gender | null;
    age_group: string;
    round_robin: boolean;
    gold: IMedalistWire;
    silver: IMedalistWire;
    bronze: IMedalistWire[];
  }[];
  tally: { unit_id: number; name: string; short_name: string; color: string; gold: number; silver: number; bronze: number; total: number }[];
  unsupported: { name: string; why: string }[];
  walkovers: { category_id: number; category: string; count: number }[];
}

const toMedalist = (m: IMedalistWire): Medalist => ({ name: m.name, unit: m.unit, unitId: m.unit_id, year: m.year });

// Đổi kết quả BE sang kiểu các màn dùng (camelCase, categoryId dạng chuỗi như phần còn lại của FE).
export function toResults(w: IResultsWire): Results {
  return {
    categoryCount: w.category_count,
    podiums: w.podiums.map((p) => ({
      categoryId: String(p.category_id),
      name: p.name,
      disciplineId: p.discipline_id,
      disciplineName: p.discipline_name,
      gender: p.gender,
      ageGroup: p.age_group,
      roundRobin: p.round_robin,
      gold: toMedalist(p.gold),
      silver: toMedalist(p.silver),
      bronze: p.bronze.map(toMedalist),
    })),
    tally: w.tally.map((t) => ({ unitId: t.unit_id, name: t.name, shortName: t.short_name, color: t.color, gold: t.gold, silver: t.silver, bronze: t.bronze, total: t.total })),
    unsupported: w.unsupported,
    walkovers: w.walkovers.map((x) => ({ categoryId: String(x.category_id), category: x.category, count: x.count })),
  };
}

/** Bục trao giải của các nội dung đã đấu xong và bảng tổng sắp theo CLB (BE thật: GET /admin/events/:id/results). */
export const getResults = async (eventId: string) => toResults(await competition.get<IResultsWire>(`/admin/events/${eventId}/results`));
