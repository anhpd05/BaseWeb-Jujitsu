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
export const slotEnd = (s: BoardSlot) => slotStart(s) + s.queue.length * slotPace(s);

/** Planned start of the i-th match on a mat. */
export const timeAt = (s: BoardSlot, i: number) => hhmm(slotStart(s) + i * slotPace(s)).slice(0, 5);

/** Played or playing matches cannot be moved. */
export const isLocked = (m: Pick<MatchDTO, "status">) => m.status === "FINISHED" || m.status === "FIGHTING";

const WEEKDAY = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
/** "2026-11-15" -> "CN" */
export const weekday = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return WEEKDAY[new Date(y, m - 1, d).getDay()];
};

/** "Chung kết", "Cách chung kết 2 vòng" or "Vòng tròn · vòng 3". */
export const roundDistance = (m: Pick<MatchDTO, "roundRobin" | "bracketRounds" | "roundNumber">) =>
  m.roundRobin ? `Vòng tròn · vòng ${m.roundNumber}` : m.bracketRounds - m.roundNumber === 0 ? "Chung kết" : `Cách chung kết ${m.bracketRounds - m.roundNumber} vòng`;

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
    if (s.queue.length > s.maxMatches) warns.push({ text: `${s.name} có ${s.queue.length} trận, vượt trần ${s.maxMatches} trận/sàn.`, severe: true });
    if (slotEnd(s) >= 1440) warns.push({ text: `${s.name} kết thúc dự kiến ${hhmm(slotEnd(s))} — vượt quá 24 giờ.`, severe: true });
    const perCat = new Map<string, number>();
    s.queue.forEach((id) => {
      const c = byId.get(id)?.categoryName;
      if (c) perCat.set(c, (perCat.get(c) ?? 0) + 1);
    });
    perCat.forEach((n, c) => n > 10 && warns.push({ text: `${c} chiếm ${n} trận ở ${s.name} — nội dung quá lớn cho một sàn.`, severe: false }));
  });
  return warns;
}
