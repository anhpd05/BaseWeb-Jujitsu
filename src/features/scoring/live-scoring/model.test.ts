import { describe, expect, it } from "vitest";
import { blankStats, finishRound, matLabel, sheetNote, type Stats } from "./model";

describe("matLabel", () => {
  it("renames the leading Sàn of the organiser's mat name and keeps the rest", () => {
    expect(matLabel("Sàn 2")).toBe("Mat 2");
    expect(matLabel("Sàn A - Nhà thi đấu")).toBe("Mat A - Nhà thi đấu");
    expect(matLabel("Sàng lọc")).toBe("Sàng lọc");
    expect(matLabel("")).toBe("");
  });
});

const stats = (o: Partial<Stats>): Stats => ({ ...blankStats(), ...o });

describe("sheetNote", () => {
  it("writes the zero-score penalty of each corner in English", () => {
    expect(sheetNote({ red: stats({ oob: 3 }), blue: stats({ minus: 2 }) })).toEqual({
      text: "RED 0: 3x OUT OF BOUNDARY · BLUE 0: 2x -1 POINT",
      warn: true,
    });
  });

  it("falls back to the finish, then OFFICIAL", () => {
    expect(sheetNote({ red: stats({ oob: 2, minus: 1 }), blue: stats({ fin: "SUB" }) })).toEqual({ text: "BLUE SUB", warn: false });
    expect(sheetNote({ red: stats({}), blue: stats({}) })).toEqual({ text: "OFFICIAL", warn: false });
  });
});

describe("finishRound", () => {
  const base = { roundCount: 2, otUsed: false };

  it("defaults to the last approved round when the clock is still on round 1", () => {
    expect(finishRound({ ...base, round: 2, timerRound: 1 })).toBe(2);
  });

  it("uses the clock round when it ran ahead of approval", () => {
    expect(finishRound({ ...base, round: 1, timerRound: 2 })).toBe(2);
  });

  it("stays within the match's rounds, counting OT only once it exists", () => {
    expect(finishRound({ ...base, round: 3, timerRound: 3 })).toBe(2);
    expect(finishRound({ roundCount: 2, otUsed: true, round: 3, timerRound: 3 })).toBe(3);
    expect(finishRound({ ...base, round: 0, timerRound: undefined })).toBe(1);
  });
});
