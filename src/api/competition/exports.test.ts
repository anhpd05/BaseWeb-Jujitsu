import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  put: vi.fn(),
  listCategories: vi.fn(),
  getBracket: vi.fn(),
  download: vi.fn(async () => undefined),
}));
vi.mock("@/lib/http", () => ({ competition: { get: mocks.get, put: mocks.put } }));
vi.mock("@/lib/xlsx", () => ({ downloadXlsx: mocks.download }));
vi.mock("./categories", () => ({ listCategories: mocks.listCategories }));
vi.mock("./brackets", async (load) => ({ ...(await load<typeof import("./brackets")>()), getBracket: mocks.getBracket }));

import { getMedalAdjustments, saveMedalAdjustments } from "./brackets";
import { exportBrackets, listBracketCategories } from "./events";

beforeEach(() => vi.clearAllMocks());

const side = (name: string) => ({ name, unit: `CLB ${name}` });

describe("xuất sơ đồ", () => {
  it("listBracketCategories chỉ lấy hạng mục đã có sơ đồ, đánh dấu bản nháp", async () => {
    mocks.listCategories.mockResolvedValueOnce([
      { id: "1", name: "Nam 50kg", bracket: "published" },
      { id: "2", name: "Nam 55kg", bracket: "none" },
      { id: "3", name: "Nữ 48kg", bracket: "draft" },
    ]);
    expect(await listBracketCategories("15")).toEqual([
      { id: "1", name: "Nam 50kg", draft: false },
      { id: "3", name: "Nữ 48kg", draft: true },
    ]);
  });

  it("exportBrackets: mỗi hạng mục một trang theo vòng; hạng mục mất sơ đồ bị bỏ qua", async () => {
    mocks.getBracket.mockImplementation(async (id: string) =>
      id === "1"
        ? {
            rounds: [
              { label: "Bán kết", matches: [{ bout: 3, bye: false, red: side("A"), blue: side("B"), resultText: "Đỏ thắng KO" }] },
              { label: "Chung kết", matches: [{ bout: null, bye: true, red: side("A"), blue: side("—"), resultText: "" }] },
            ],
          }
        : null,
    );
    const n = await exportBrackets("15", [
      { id: "1", name: "Nam 50kg" },
      { id: "9", name: "Đã xóa" },
    ]);
    expect(n).toBe(1);
    expect(mocks.download).toHaveBeenCalledWith("so-do-giai-15.xlsx", [
      {
        name: "Nam 50kg",
        header: ["Vòng", "Trận số", "Góc đỏ", "Đơn vị đỏ", "Góc xanh", "Đơn vị xanh", "Kết quả"],
        rows: [
          ["Bán kết", 3, "A", "CLB A", "B", "CLB B", "Đỏ thắng KO"],
          ["Chung kết", null, "A", "CLB A", "—", "CLB —", "Miễn đấu"],
        ],
      },
    ]);
  });

  it("không còn sơ đồ nào thì không tải file, trả 0", async () => {
    mocks.getBracket.mockResolvedValue(null);
    expect(await exportBrackets("15", [{ id: "9", name: "X" }])).toBe(0);
    expect(mocks.download).not.toHaveBeenCalled();
  });
});

describe("điều chỉnh huy chương", () => {
  it("getMedalAdjustments đổi điểm sang chuỗi của form, quyết định null thành \"\"", async () => {
    mocks.get.mockResolvedValueOnce([
      { registration_id: 11, eligible: false, btc_points: null, decision: null },
      { registration_id: 12, eligible: true, btc_points: 7, decision: "WAIVED" },
    ]);
    expect(await getMedalAdjustments("9")).toEqual([
      { entryId: 11, eligible: false, points: "", override: "" },
      { entryId: 12, eligible: true, points: "7", override: "WAIVED" },
    ]);
    expect(mocks.get).toHaveBeenCalledWith("/admin/categories/9/medals");
  });

  it("saveMedalAdjustments gửi snake_case; ô điểm trống là null", async () => {
    await saveMedalAdjustments("9", [
      { entryId: 11, eligible: true, points: " ", override: "NONE" },
      { entryId: 12, eligible: true, points: "12", override: "" },
    ]);
    expect(mocks.put).toHaveBeenCalledWith("/admin/categories/9/medals", {
      rows: [
        { registration_id: 11, eligible: true, btc_points: null, decision: "NONE" },
        { registration_id: 12, eligible: true, btc_points: 12, decision: null },
      ],
    });
  });
});
