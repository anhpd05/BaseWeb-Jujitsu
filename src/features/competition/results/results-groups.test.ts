import { describe, expect, it } from "vitest";
import type { Medalist, Podium } from "@/api/competition/results";
import { groupPodiums, tallyOf, weightOf, withShare } from "./results-groups";

const m = (unitId: number, unit = `CLB ${unitId}`): Medalist => ({ registrationId: unitId, name: `VĐV ${unitId}`, unit, unitId, year: "2000" });
const pod = (id: string, disc: [number, string], gender: Podium["gender"], gold: Medalist, silver: Medalist, bronze: Medalist[] = []): Podium => ({
  categoryId: id, name: `${disc[1]} ${gender} 60kg`, disciplineId: disc[0], disciplineName: disc[1], gender, ageGroup: "O18", roundRobin: false, gold, silver, bronze,
});

describe("groupPodiums", () => {
  it("Hiện đại trước Truyền thống, Nam trước Nữ", () => {
    const tt = [2, "Truyền thống"] as [number, string];
    const hd = [1, "Hiện đại"] as [number, string];
    const groups = groupPodiums([pod("1", tt, "F", m(1), m(2)), pod("2", hd, "F", m(1), m(2)), pod("3", tt, "M", m(1), m(2)), pod("4", hd, "M", m(1), m(2)), pod("5", hd, "M", m(3), m(4))]);
    expect(groups.map((g) => g.label)).toEqual(["Hiện đại · Nam", "Hiện đại · Nữ", "Truyền thống · Nam", "Truyền thống · Nữ"]);
    expect(groups[0].podiums.map((p) => p.categoryId)).toEqual(["4", "5"]);
  });
});

describe("tallyOf / withShare", () => {
  it("đếm vàng, bạc, đồng; xếp theo vàng; tỉ lệ theo tổng", () => {
    const rows = withShare(tallyOf([pod("1", [1, "Hiện đại"], "M", m(1), m(2), [m(3), m(2)])]));
    expect(rows.map((r) => [r.unitId, r.gold, r.silver, r.bronze, r.total, r.rank, r.share])).toEqual([
      [1, 1, 0, 0, 1, 1, 25],
      [2, 0, 1, 1, 2, 2, 50],
      [3, 0, 0, 1, 1, 3, 25],
    ]);
  });
  it("bằng đúng vàng, bạc, đồng thì đồng hạng; dòng kế tiếp nhảy hạng (1-1-3)", () => {
    const row = (unitId: number, gold: number, silver: number, bronze: number) => ({ unitId, name: `CLB ${unitId}`, shortName: "", color: "", gold, silver, bronze, total: gold + silver + bronze });
    const rows = withShare([row(1, 2, 1, 0), row(2, 2, 1, 0), row(3, 1, 0, 0), row(4, 1, 0, 0), row(5, 0, 0, 1)]);
    expect(rows.map((r) => r.rank)).toEqual([1, 1, 3, 3, 5]);
  });
  it("không có dữ liệu thì tỉ lệ 0, không chia cho 0", () => {
    expect(withShare([])).toEqual([]);
  });
});

describe("weightOf", () => {
  it("lấy hạng cân trong tên, không có thì cả tên", () => {
    expect(weightOf(pod("1", [1, "Hiện đại"], "M", m(1), m(2)))).toBe("60kg");
    expect(weightOf({ ...pod("1", [1, "x"], "M", m(1), m(2)), name: "Duo Nam" })).toBe("Duo Nam");
  });
});
