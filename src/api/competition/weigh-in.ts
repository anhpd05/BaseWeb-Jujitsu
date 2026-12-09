// competition · cân võ sĩ theo ngày thi đấu; chốt cân ghi thắng WO vào trận và sơ đồ.
import { competition } from "@/lib/http";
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
        text: "Hai góc rớt cân — không tự ghi kết quả, giữ chờ BTC xử lý tay",
      };
    if (r === "FAIL") return { ...base, kind: "WALKOVER", text: "Xanh thắng WO (đỏ rớt cân)" };
    if (b === "FAIL") return { ...base, kind: "WALKOVER", text: "Đỏ thắng WO (xanh rớt cân)" };
    return { ...base, kind: "OK", text: "Hai góc đạt" };
  });
}

// Hợp đồng BE: BE-Jujitsu/apps/competition/src/features/weigh-in/context.md (route /admin/events/:eventId/weigh-in/..., snake_case).
type WeighCornerWire = {
  match_id: number;
  bout: number | null;
  round_label: string;
  corner: "red" | "blue";
  category_id: number;
  category_name: string;
  age_group: string;
  limit_kg: number | null;
  match_finished: boolean;
} & (
  | { tbd: true; placeholder: string }
  | { tbd: false; entry_id: number; name: string; unit: string; unit_short: string; gender: Gender; entry: WeighEntry }
);

type WeighDaySummaryWire = Omit<WeighDaySummary, "savedAt"> & { saved_at: string };

const toSummary = ({ saved_at, ...rest }: WeighDaySummaryWire): WeighDaySummary => ({ ...rest, savedAt: saved_at });

const toCorner = (c: WeighCornerWire): WeighCorner => {
  const base = {
    matchId: String(c.match_id),
    bout: c.bout,
    roundLabel: c.round_label,
    corner: c.corner,
    categoryId: String(c.category_id),
    categoryName: c.category_name,
    ageGroup: c.age_group,
    limitKg: c.limit_kg,
    matchFinished: c.match_finished,
  };
  return c.tbd
    ? { ...base, tbd: true, placeholder: c.placeholder }
    : { ...base, tbd: false, entryId: c.entry_id, name: c.name, unit: c.unit, unitShort: c.unit_short, gender: c.gender, entry: c.entry };
};

/** null when the schedule has not been published (weigh lists come from it). */
export const listWeighDays = (eventId: string) =>
  competition.get<WeighDaySummaryWire[] | null>(`/admin/events/${eventId}/weigh-in/days`).then((rows) => rows && rows.map(toSummary));

export const getWeighDay = (eventId: string, day: number) =>
  competition.get<{ summary: WeighDaySummaryWire; corners: WeighCornerWire[] }>(`/admin/events/${eventId}/weigh-in/days/${day}`).then((r) => ({ summary: toSummary(r.summary), corners: r.corners.map(toCorner) }));

/**
 * Số cân BTC gõ → kg gửi BE: rỗng là xóa (null), nhận cả dấu phẩy thập phân ("60,5"), làm tròn 2 số lẻ.
 * Gõ dở hoặc sai (không phải số dương) thì undefined: không gửi, để không xóa nhầm số đã lưu.
 */
export function parseKg(text: string): number | null | undefined {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const kg = Number(trimmed.replace(",", "."));
  return Number.isFinite(kg) && kg > 0 && kg < 1000 ? Math.round(kg * 100) / 100 : undefined;
}

/** Autosave of edited rows (key = entry id = registration id). Empty time or kg clears the value. */
export const saveWeighEntries = (eventId: string, day: number, changes: Record<number, Partial<WeighEntry>>) =>
  competition.patch(`/admin/events/${eventId}/weigh-in/days/${day}/entries`, {
    entries: Object.entries(changes).map(([registrationId, c]) => ({
      registration_id: Number(registrationId),
      ...(c.time !== undefined && { weigh_time: c.time || null }),
      ...(c.kg !== undefined && parseKg(c.kg) !== undefined && { weight_kg: parseKg(c.kg) }),
      ...(c.status !== undefined && { status: c.status }),
    })),
  });

/** Locks weighed corners, writes walkovers into matches and brackets. Returns how many matches are still held. */
export const commitWeighDay = (eventId: string, day: number) => competition.post<{ held: number }>(`/admin/events/${eventId}/weigh-in/days/${day}/commit`).then((r) => r.held);
