import type { MatchDTO } from "@/features/competition/matches";
import type { BoardSlot } from "@/api/competition/schedule";

export const toMinutes = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);

/** 570 -> "09:30" (+ " (+1 ngày)" past midnight). */
export function hhmm(min: number) {
  const d = Math.floor(min / 1440);
  const m = min % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}${d ? ` (+${d} ngày)` : ""}`;
}

export const slotStart = (s: BoardSlot) => toMinutes(s.startTime) + s.delayMinutes;
export const slotPace = (s: BoardSlot) => s.matchMin + s.restMin;
/** Planned end of a mat whose queue spans `depth` places (default: one place per queued match). */
export const slotEnd = (s: BoardSlot, depth = s.queue.length) => slotStart(s) + depth * slotPace(s);

/** Planned start of the i-th match on a mat. */
export const timeAt = (s: BoardSlot, i: number) => hhmm(slotStart(s) + i * slotPace(s)).slice(0, 5);

/** Played or playing matches cannot be moved. */
export const isLocked = (m: Pick<MatchDTO, "status">) => m.status === "FINISHED" || m.status === "FIGHTING";

/**
 * Số chỗ hàng chờ của sàn để tính giờ kết thúc. Sàn đã bắt đầu (có trận đã chốt trên sàn đang/đã đấu) giữ đúng vị trí đã
 * chốt, có thể có chỗ trống, nên tính theo vị trí lớn nhất + 1; sàn khác theo số trận trong hàng chờ.
 */
export function queueDepth(s: BoardSlot, byId: Map<string, MatchDTO>) {
  const published = s.queue.map((id) => byId.get(id)).filter((m): m is MatchDTO => m?.slotId === s.slotId);
  if (!published.some(isLocked)) return s.queue.length;
  return Math.max(s.queue.length, ...published.map((m) => (m.queuePosition ?? -1) + 1));
}

const LAST = Number.MAX_SAFE_INTEGER;
/**
 * Bout numbers the board gets when the whole schedule is published, by the backend's rule: day by day, position by
 * position across the day's mats (display order, then id); mats that have started keep their numbers and the others
 * take the smallest free one. Matches with no data and pool matches get none.
 */
export function draftBoutNumbers(slots: BoardSlot[], byId: Map<string, MatchDTO>, started: Set<string>) {
  const numbers = new Map<string, number>();
  slots.forEach((s) => {
    if (!started.has(s.slotId)) return;
    s.queue.forEach((id) => {
      const bout = byId.get(id)?.bout;
      if (bout != null) numbers.set(id, bout);
    });
  });
  const kept = new Set(numbers.values());
  let next = 1;
  const take = () => {
    while (kept.has(next)) next++;
    return next++;
  };
  // Sàn mới chưa có display_order / id số của BE thì xếp sau, giữ thứ tự trên bảng.
  const idOf = (s: BoardSlot) => (/^\d+$/.test(s.slotId) ? Number(s.slotId) : LAST);
  const ordered = slots
    .map((s, i) => ({ s, i }))
    .sort((a, b) => a.s.day - b.s.day || (a.s.displayOrder ?? LAST) - (b.s.displayOrder ?? LAST) || idOf(a.s) - idOf(b.s) || a.i - b.i)
    .map(({ s }) => s);
  [...new Set(ordered.map((s) => s.day))].forEach((day) => {
    const mats = ordered.filter((s) => s.day === day && !started.has(s.slotId));
    const depth = Math.max(0, ...mats.map((s) => s.queue.length));
    for (let p = 0; p < depth; p++)
      mats.forEach((s) => {
        const id = s.queue[p];
        if (id && byId.has(id)) numbers.set(id, take());
      });
  });
  return numbers;
}

/** Colour group of a round on the board: final, semi-final, quarter-final, earlier KO rounds, or round robin. */
export type RoundTone = "final" | "semi" | "quarter" | "early" | "rr";
const KO_TONES: RoundTone[] = ["final", "semi", "quarter"];
export const roundTone = (m: Pick<MatchDTO, "roundRobin" | "bracketRounds" | "roundNumber">): RoundTone =>
  m.roundRobin ? "rr" : (KO_TONES[m.bracketRounds - m.roundNumber] ?? "early");

/** Drag-and-drop ids on the schedule board. Prefixed so a match id never collides with a mat id. */
export const dndId = {
  match: (id: string) => `m:${id}`,
  group: (key: string) => `g:${key}`,
  slot: (id: string) => `slot:${id}`,
  chip: (id: string) => `chip:${id}`,
  pool: "pool",
};
/** "m:22" -> { kind: "m", value: "22" }; "pool" -> { kind: "pool", value: "" }. */
export function parseDndId(id: string | number) {
  const s = String(id);
  const i = s.indexOf(":");
  return i < 0 ? { kind: s, value: "" } : { kind: s.slice(0, i), value: s.slice(i + 1) };
}
/** What is being dragged: one match, or every pool match of one category round. */
export type DragData = { type: "match"; matchId: string; slotId?: string } | { type: "group"; matchIds: string[]; label: string };

const WEEKDAY = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
/** "2026-11-15" -> "CN" */
export const weekday = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return WEEKDAY[new Date(y, m - 1, d).getDay()];
};

/** Board warnings for one day: busy athletes, mats over capacity or past midnight, huge categories. */
export function dayWarnings(day: number, slots: BoardSlot[], byId: Map<string, MatchDTO>, nameOf: (athleteId: number) => string) {
  const warns: { text: string; severe: boolean }[] = [];
  const counts = new Map<number, number>();
  slots.forEach((s) =>
    s.queue.forEach((id) => {
      const m = byId.get(id);
      [m?.redAthleteId, m?.blueAthleteId].forEach((a) => a && counts.set(a, (counts.get(a) ?? 0) + 1));
    }),
  );
  const busy = [...counts].filter(([, n]) => n >= 3).map(([id, n]) => `${nameOf(id)} (${n})`);
  if (busy.length) warns.push({ text: `${busy.length} VĐV có từ 3 trận trở lên trong ngày ${day}: ${busy.slice(0, 4).join(", ")}${busy.length > 4 ? ` và ${busy.length - 4} VĐV khác` : ""}.`, severe: false });
  slots.forEach((s) => {
    if (s.maxMatches !== null && s.queue.length > s.maxMatches) warns.push({ text: `${s.name} có ${s.queue.length} trận, vượt trần ${s.maxMatches} trận/sàn.`, severe: true });
    const end = slotEnd(s, queueDepth(s, byId));
    if (end >= 1440) warns.push({ text: `${s.name} kết thúc dự kiến ${hhmm(end)} — vượt quá 24 giờ.`, severe: true });
    const perCat = new Map<string, number>();
    s.queue.forEach((id) => {
      const c = byId.get(id)?.categoryName;
      if (c) perCat.set(c, (perCat.get(c) ?? 0) + 1);
    });
    perCat.forEach((n, c) => n > 10 && warns.push({ text: `${c} chiếm ${n} trận ở ${s.name} — nội dung quá lớn cho một sàn.`, severe: false }));
  });
  return warns;
}
