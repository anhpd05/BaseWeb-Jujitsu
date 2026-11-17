// competition · cân võ sĩ theo ngày thi đấu; chốt cân ghi thắng WO vào trận và sơ đồ.
import { competition } from "@/api/gateway";
import type { Gender } from "@/types/domain";

export type WeighStatus = "PASS" | "FAIL" | null;
export type WeighEntry = {
  time: string;
  kg: string;
  status: WeighStatus;
  committed: boolean;
};

/** One corner to weigh: the athlete of a scheduled match corner, or a placeholder waiting for a winner. */
export type WeighCorner = {
  matchId: string;
  bout: number | null;
  roundLabel: string;
  corner: "red" | "blue";
  categoryId: string;
  categoryName: string;
  ageGroup: string;
  limitKg: number | null;
  matchFinished: boolean;
} & (
  | { tbd: true; placeholder: string }
  | {
      tbd: false;
      entryId: number;
      name: string;
      unit: string;
      unitShort: string;
      gender: Gender;
      entry: WeighEntry;
    }
);

export type WeighDayStats = {
  total: number;
  corners: number;
  tbd: number;
  weighed: number;
  passed: number;
  failed: number;
  entered: number;
  pending: number;
};

export type WeighDaySummary = {
  day: number;
  date: string;
  committed: boolean;
  savedAt: string;
  mats: number;
  matches: number;
  stats: WeighDayStats;
};

export type CommitOutcome = {
  matchId: string;
  bout: number | null;
  category: string;
  kind: "OK" | "HELD" | "NO_WINNER" | "WALKOVER";
  text: string;
};

/** What committing a day would do to each scheduled match of it. */
export function commitOutcomes(corners: WeighCorner[]): CommitOutcome[] {
  const byMatch = new Map<string, WeighCorner[]>();
  corners.filter((c) => !c.matchFinished).forEach((c) => byMatch.set(c.matchId, [...(byMatch.get(c.matchId) ?? []), c]));
  return [...byMatch.values()].map(([red, blue]) => {
    const st = (c: WeighCorner) => (c.tbd ? "TBD" : c.entry.status);
    const r = st(red);
    const b = st(blue);
    const base = {
      matchId: red.matchId,
      bout: red.bout,
      category: red.categoryName,
    };
    if (r === "TBD" || b === "TBD" || !r || !b)
      return {
        ...base,
        kind: "HELD",
        text: `Giữ chờ: ${r === "TBD" || b === "TBD" ? "góc chưa có người" : "còn góc chưa cân"}`,
      };
    if (r === "FAIL" && b === "FAIL")
      return {
        ...base,
        kind: "NO_WINNER",
        text: "Hai góc rớt cân — không có người thắng",
      };
    if (r === "FAIL") return { ...base, kind: "WALKOVER", text: "Xanh thắng WO (đỏ rớt cân)" };
    if (b === "FAIL") return { ...base, kind: "WALKOVER", text: "Đỏ thắng WO (xanh rớt cân)" };
    return { ...base, kind: "OK", text: "Hai góc đạt" };
  });
}

/** null when the schedule has not been published (weigh lists come from it). */
export const listWeighDays = (eventId: string) => competition.get<WeighDaySummary[] | null>(`/events/${eventId}/weigh-in/days`);

export const getWeighDay = (day: number) => competition.get<{ summary: WeighDaySummary; corners: WeighCorner[] }>(`/weigh-in/days/${day}`);

/** Autosave of edited rows (key = entry id). */
export const saveWeighEntries = (day: number, changes: Record<number, Partial<WeighEntry>>) => competition.patch(`/weigh-in/days/${day}/entries`, changes);

/** Locks weighed corners, writes walkovers into matches and brackets. Returns how many matches are still held. */
export const commitWeighDay = (day: number) => competition.post<number>(`/weigh-in/days/${day}/commit`);
