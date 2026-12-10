import { describe, expect, it } from "vitest";
import type { BoardSlot } from "@/api/competition/schedule";
import type { MatchDTO } from "@/features/competition/matches";
import { dayWarnings, draftBoutNumbers, hhmm, parseDndId, queueDepth, roundTone, timeAt } from "./model";

const slot = (over: Partial<BoardSlot> & Pick<BoardSlot, "slotId">): BoardSlot => ({
  name: `Sàn ${over.slotId}`,
  day: 1,
  startTime: "08:00",
  matchMin: 10,
  restMin: 5,
  delayMinutes: 0,
  maxMatches: null,
  queue: [],
  ...over,
});
const match = (over: Partial<MatchDTO> & Pick<MatchDTO, "id">) => ({ status: "SCHEDULED", bout: null, slotId: null, ...over }) as MatchDTO;
const byId = (...ms: MatchDTO[]) => new Map(ms.map((m) => [m.id, m]));

describe("schedule times", () => {
  it("formats minutes, flagging a schedule that runs past midnight", () => {
    expect(hhmm(570)).toBe("09:30");
    expect(hhmm(1440 + 15)).toBe("00:15 (+1 ngày)");
  });

  it("places the i-th match by start time, delay and pace", () => {
    const s = slot({ slotId: "1", delayMinutes: 20 });
    expect(timeAt(s, 0)).toBe("08:20");
    expect(timeAt(s, 3)).toBe("09:05");
  });
});

describe("queueDepth", () => {
  it("counts queued matches on a mat that has not started", () => {
    expect(queueDepth(slot({ slotId: "1", queue: ["a", "b"] }), byId(match({ id: "a" }), match({ id: "b" })))).toBe(2);
  });

  it("keeps gaps on a started mat: the furthest locked position decides", () => {
    const m = byId(match({ id: "a", slotId: "1", status: "FINISHED", queuePosition: 4 }), match({ id: "b", slotId: "1" }));
    expect(queueDepth(slot({ slotId: "1", queue: ["a", "b"] }), m)).toBe(5);
  });
});

describe("draftBoutNumbers", () => {
  it("numbers position by position across the day's mats, in display order", () => {
    const slots = [slot({ slotId: "2", displayOrder: 2, queue: ["c", "d"] }), slot({ slotId: "1", displayOrder: 1, queue: ["a", "b"] })];
    const nums = draftBoutNumbers(slots, byId(...["a", "b", "c", "d"].map((id) => match({ id }))), new Set());
    expect(Object.fromEntries(nums)).toEqual({ a: 1, c: 2, b: 3, d: 4 });
  });

  it("lets a started mat keep its numbers and fills the others with the free ones", () => {
    const slots = [slot({ slotId: "1", queue: ["a"] }), slot({ slotId: "2", queue: ["b", "c"] })];
    const nums = draftBoutNumbers(slots, byId(match({ id: "a", bout: 1 }), match({ id: "b" }), match({ id: "c" })), new Set(["1"]));
    expect(Object.fromEntries(nums)).toEqual({ a: 1, b: 2, c: 3 });
  });

  it("skips queue entries with no match data", () => {
    const nums = draftBoutNumbers([slot({ slotId: "1", queue: ["ghost", "a"] })], byId(match({ id: "a" })), new Set());
    expect(Object.fromEntries(nums)).toEqual({ a: 1 });
  });
});

describe("dayWarnings", () => {
  it("flags a mat over its cap and a mat that ends after midnight as severe", () => {
    const full = slot({ slotId: "1", maxMatches: 1, queue: ["a", "b"] });
    const late = slot({ slotId: "2", startTime: "23:50", queue: ["c"] });
    const warns = dayWarnings(1, [full, late], byId(match({ id: "a" }), match({ id: "b" }), match({ id: "c" })), String);
    expect(warns).toEqual([
      { text: "Sàn 1 có 2 trận, vượt trần 1 trận/sàn.", severe: true },
      { text: "Sàn 2 kết thúc dự kiến 00:05 (+1 ngày) — vượt quá 24 giờ.", severe: true },
    ]);
  });

  it("warns (not severe) about an athlete with three matches in a day", () => {
    const ms = ["a", "b", "c"].map((id) => match({ id, redAthleteId: 7 }));
    const warns = dayWarnings(2, [slot({ slotId: "1", queue: ["a", "b", "c"] })], byId(...ms), () => "Nguyễn Văn A");
    expect(warns).toEqual([{ text: "1 VĐV có từ 3 trận trở lên trong ngày 2: Nguyễn Văn A (3).", severe: false }]);
  });
});

describe("board helpers", () => {
  it("colours rounds by distance to the final", () => {
    expect(roundTone({ roundRobin: false, bracketRounds: 4, roundNumber: 4 })).toBe("final");
    expect(roundTone({ roundRobin: false, bracketRounds: 4, roundNumber: 2 })).toBe("quarter");
    expect(roundTone({ roundRobin: false, bracketRounds: 4, roundNumber: 1 })).toBe("early");
    expect(roundTone({ roundRobin: true, bracketRounds: 0, roundNumber: 1 })).toBe("rr");
  });

  it("parses drag ids, keeping colons inside the value", () => {
    expect(parseDndId("m:22")).toEqual({ kind: "m", value: "22" });
    expect(parseDndId("pool")).toEqual({ kind: "pool", value: "" });
    expect(parseDndId("g:cat:1")).toEqual({ kind: "g", value: "cat:1" });
  });
});
