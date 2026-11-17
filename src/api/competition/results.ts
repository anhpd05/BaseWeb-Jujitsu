// competition · kết quả chính thức: bục trao giải từng nội dung và bảng tổng sắp theo CLB.
import { competition } from "@/api/gateway";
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

/** Podiums of finished categories and the medal table by club. */
export const getResults = (eventId: string) => competition.get<Results>(`/events/${eventId}/results`);
