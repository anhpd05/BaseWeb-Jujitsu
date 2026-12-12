import { describe, expect, it } from "vitest";
import { countActiveFilters, EMPTY_FILTERS } from "./filters";

describe("countActiveFilters", () => {
  it("đếm số ô lọc khác mặc định, bỏ qua ô tìm tên", () => {
    expect(countActiveFilters(EMPTY_FILTERS)).toBe(0);
    expect(countActiveFilters({ ...EMPTY_FILTERS, athlete: "An" })).toBe(0);
    expect(countActiveFilters({ ...EMPTY_FILTERS, kg: "60", unitId: "3" })).toBe(2);
  });
});
