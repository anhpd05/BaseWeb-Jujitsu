import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { MedalTallyRow } from "@/api/competition/results";
import { ResultsTallyTab } from "./ResultsTallyTab";

const row = (unitId: number, name: string, gold: number, silver: number, bronze: number): MedalTallyRow => ({
  unitId, name, shortName: name, color: "", gold, silver, bronze, total: gold + silver + bronze,
});

describe("ResultsTallyTab", () => {
  it("hai đơn vị bằng huy chương hiện cùng hạng, đơn vị sau nhảy hạng", () => {
    render(<ResultsTallyTab tally={[row(1, "Đoàn An Giang", 2, 1, 0), row(2, "Đoàn Bắc Ninh", 2, 1, 0), row(3, "Đoàn Cần Thơ", 1, 0, 0)]} />);
    const rank = (name: string) => screen.getByText(name).closest("tr")!.querySelector(".rs-rank b")!.textContent;
    expect(rank("Đoàn An Giang")).toBe("1");
    expect(rank("Đoàn Bắc Ninh")).toBe("1");
    expect(rank("Đoàn Cần Thơ")).toBe("3");
  });
});
