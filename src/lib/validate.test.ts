import { describe, expect, it } from "vitest";
import { isCccd, isPastOrToday, isPositiveIntId, isVnPhone, refereeBirthYearError, todayIso } from "./validate";

describe("validate", () => {
  it("isVnPhone nhận số 10 chữ số đầu 0 hoặc +84, bỏ qua dấu cách", () => {
    expect(isVnPhone("0912345678")).toBe(true);
    expect(isVnPhone("+84912345678")).toBe(true);
    expect(isVnPhone("0912 345 678")).toBe(true);
    expect(isVnPhone("091234567")).toBe(false);
    expect(isVnPhone("abc")).toBe(false);
  });

  it("isCccd chỉ nhận đúng 12 chữ số", () => {
    expect(isCccd("001203004567")).toBe(true);
    expect(isCccd("00120300456")).toBe(false);
    expect(isCccd("00120300456a")).toBe(false);
  });

  it("isPastOrToday chặn ngày tương lai", () => {
    expect(isPastOrToday(todayIso())).toBe(true);
    expect(isPastOrToday("2000-01-01")).toBe(true);
    expect(isPastOrToday("2999-01-01")).toBe(false);
  });

  it("isPositiveIntId chặn id không phải số nguyên dương", () => {
    expect(isPositiveIntId("12")).toBe(true);
    expect(isPositiveIntId("abc")).toBe(false);
    expect(isPositiveIntId("0")).toBe(false);
    expect(isPositiveIntId("1.5")).toBe(false);
  });
});

describe("refereeBirthYearError", () => {
  it("cho trống, chặn năm ngoài khoảng và số lẻ", () => {
    expect(refereeBirthYearError("")).toBeNull();
    expect(refereeBirthYearError("1980")).toBeNull();
    expect(refereeBirthYearError("0")).not.toBeNull();
    expect(refereeBirthYearError("3000")).not.toBeNull();
    expect(refereeBirthYearError("1980.5")).not.toBeNull();
  });
});
