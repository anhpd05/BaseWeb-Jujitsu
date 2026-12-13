import { describe, expect, it } from "vitest";
import type { CategorySummary } from "./categories";
import { toPublicResults } from "./public";
import type { Medalist, Results } from "./results";

const cat = (over: Partial<CategorySummary> & { id: string; name: string }): CategorySummary =>
  ({ kg: 50, gender: "M", ageGroup: "15–17 tuổi", type: "INDIVIDUAL", disciplineName: "Fighting", ...over }) as CategorySummary;
const person = (name: string, unit: string): Medalist => ({ registrationId: 1, name, unit, unitId: 1, year: "2010" });

const results: Results = {
  categoryCount: 3,
  podiums: [
    {
      categoryId: "1",
      name: "Nam 50kg",
      disciplineId: 1,
      disciplineName: "Fighting",
      gender: "M",
      ageGroup: "15–17 tuổi",
      roundRobin: false,
      gold: person("An", "HNO"),
      silver: person("Bình", "HCM"),
      bronze: [person("Cường", "DNA"), person("Dũng", "HUE")],
    },
  ],
  tally: [
    { unitId: 7, name: "Hà Nội", shortName: "HNO", color: "red", gold: 1, silver: 0, bronze: 0, total: 1 },
    { unitId: 8, name: "TP.HCM", shortName: "HCM", color: "blue", gold: 0, silver: 1, bronze: 0, total: 1 },
  ],
  unsupported: [],
  walkovers: [],
};

describe("toPublicResults", () => {
  const out = toPublicResults(
    [cat({ id: "1", name: "Nam 50kg" }), cat({ id: "2", name: "Nam 55kg", kg: 55 }), cat({ id: "3", name: "Nữ đồng đội", gender: "F", type: "TEAM" })],
    results,
  );

  it("nhóm mọi hạng mục theo loại hình · giới tính · lứa tuổi, kể cả hạng mục chưa có huy chương", () => {
    expect(out.groups.map((g) => [g.title, g.categories.map((c) => c.categoryId)])).toEqual([
      ["Fighting · Nam · 15–17 tuổi", ["1", "2"]],
      ["Fighting · Nữ · 15–17 tuổi", ["3"]],
    ]);
    const [done, pending] = out.groups[0].categories;
    expect(done).toMatchObject({ hasResult: true, gold: [{ name: "An", unit: "HNO" }], bronze: [{ name: "Cường" }, { name: "Dũng" }] });
    expect(pending).toMatchObject({ hasResult: false, gold: [], silver: [], bronze: [] });
    expect(out.groups[1].categories[0].unsupported).toBe(true);
  });

  it("đếm huy chương, hạng mục xong, xếp hạng tổng sắp theo thứ tự BE và tạo dòng tin HCV", () => {
    expect(out).toMatchObject({ medalCount: 4, finished: 1, categoryCount: 3 });
    expect(out.tally.map((t) => [t.rank, t.shortName])).toEqual([
      [1, "HNO"],
      [2, "HCM"],
    ]);
    expect(out.tally[0]).not.toHaveProperty("unitId");
    expect(out.headlines).toEqual(["HCV Nam 50kg: An (HNO)"]);
  });

  it("ô vàng BTC không trao: không có HCV, không có dòng tin, chỉ đếm huy chương đã trao", () => {
    const withheld = toPublicResults([cat({ id: "1", name: "Nam 50kg" })], { ...results, podiums: [{ ...results.podiums[0], gold: null }] });
    expect(withheld.groups[0].categories[0]).toMatchObject({ hasResult: true, gold: [], silver: [{ name: "Bình" }] });
    expect(withheld.medalCount).toBe(3);
    expect(withheld.headlines).toEqual([]);
  });
});
