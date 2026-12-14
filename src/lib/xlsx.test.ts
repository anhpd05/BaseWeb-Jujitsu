import { describe, expect, it, vi } from "vitest";

const xlsx = vi.hoisted(() => {
  const toFile = vi.fn(async () => undefined);
  return { toFile, write: vi.fn(() => ({ toFile })) };
});
vi.mock("write-excel-file/browser", () => ({ default: xlsx.write }));

import { downloadXlsx, toSheetNames } from "./xlsx";

describe("toSheetNames", () => {
  it("bỏ ký tự Excel cấm, cắt 31 ký tự, tên trùng thêm số", () => {
    const long = "Fighting Nam 18–35 tuổi hạng 62 kg và hơn nữa";
    expect(toSheetNames(["Nam/Nữ [U18]: 50kg?", long, long, "nam", "NAM", "  "])).toEqual([
      "Nam Nữ  U18   50kg",
      long.slice(0, 31),
      `${long.slice(0, 27)} (2)`,
      "nam",
      "NAM (2)",
      "Trang",
    ]);
  });
});

describe("downloadXlsx", () => {
  it("mỗi trang một sheet, dòng tiêu đề in đậm và đóng băng, tải về đúng tên file", async () => {
    await downloadXlsx("so-do.xlsx", [
      { name: "A", header: ["Vòng", "Trận"], rows: [["Bán kết", 3]] },
      { name: "A", header: ["X"], rows: [] },
    ]);
    expect(xlsx.write).toHaveBeenCalledWith([
      { sheet: "A", stickyRowsCount: 1, data: [[{ value: "Vòng", fontWeight: "bold" }, { value: "Trận", fontWeight: "bold" }], ["Bán kết", 3]] },
      { sheet: "A (2)", stickyRowsCount: 1, data: [[{ value: "X", fontWeight: "bold" }]] },
    ]);
    expect(xlsx.toFile).toHaveBeenCalledWith("so-do.xlsx");
  });
});
