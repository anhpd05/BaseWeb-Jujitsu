import { describe, expect, it } from "vitest";
import { ageByYear, formatDate, formatDateTime, genderLabel, pad2 } from "./format";

describe("format", () => {
  it("pads numbers to two digits", () => {
    expect(pad2(5)).toBe("05");
    expect(pad2(12)).toBe("12");
  });

  it("formats ISO dates as text without timezone shifts", () => {
    expect(formatDate("2026-11-14T08:00")).toBe("14/11/2026");
    expect(formatDateTime("2026-11-14T08:00")).toBe("14/11/2026 08:00");
    expect(formatDate(null)).toBe("—");
    expect(formatDateTime(undefined)).toBe("—");
  });

  it("computes age by year like the backend (birthday ignored)", () => {
    expect(ageByYear("2000-11-15", "2026-11-14")).toBe(26);
    expect(ageByYear("2000-01-01", "2026-11-14")).toBe(26);
    expect(ageByYear(null, "2026-11-14")).toBeNull();
  });

  it("labels genders", () => {
    expect(genderLabel("M")).toBe("Nam");
    expect(genderLabel("F")).toBe("Nữ");
    expect(genderLabel(null)).toBe("Hỗn hợp");
  });
});
