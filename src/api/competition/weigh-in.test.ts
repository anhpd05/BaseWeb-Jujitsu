import { beforeEach, describe, expect, it, vi } from "vitest";

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }));
vi.mock("@/lib/http", () => ({ competition: http }));

import { commitOutcomes, commitWeighDay, getWeighDay, listWeighDays, parseKg, saveWeighEntries, type WeighCorner, type WeighStatus } from "./weigh-in";

beforeEach(() => vi.clearAllMocks());

// Một góc đã có VĐV với trạng thái cân cho trước, hoặc góc chờ người thắng (tbd).
const corner = (matchId: string, side: "red" | "blue", status: WeighStatus | "TBD", matchFinished = false): WeighCorner => {
  const base = { matchId, bout: 1, roundLabel: "Tứ kết", corner: side, categoryId: "5", categoryName: "Nam 50kg", ageGroup: "U18", limitKg: 50, matchFinished };
  return status === "TBD"
    ? { ...base, tbd: true, placeholder: "Thắng trận 1" }
    : { ...base, tbd: false, entryId: 1, name: "A", unit: "Hà Nội", unitShort: "HNO", gender: "M", entry: { time: "", kg: "", status, committed: false } };
};

describe("commitOutcomes", () => {
  it.each([
    ["PASS", "PASS", "OK", "Hai góc đạt"],
    ["FAIL", "PASS", "WALKOVER", "Xanh thắng WO (đỏ rớt cân)"],
    ["PASS", "FAIL", "WALKOVER", "Đỏ thắng WO (xanh rớt cân)"],
    ["FAIL", "FAIL", "NO_WINNER", "Hai góc rớt cân — không tự ghi kết quả, giữ chờ BTC xử lý tay"],
    [null, "PASS", "HELD", "Giữ chờ: còn góc chưa cân"],
    ["TBD", "PASS", "HELD", "Giữ chờ: góc chưa có người"],
  ] as const)("đỏ %s, xanh %s → %s", (red, blue, kind, text) => {
    expect(commitOutcomes([corner("9", "red", red), corner("9", "blue", blue)])).toEqual([
      { matchId: "9", bout: 1, category: "Nam 50kg", kind, text },
    ]);
  });

  it("bỏ qua trận đã đấu xong", () => {
    expect(commitOutcomes([corner("9", "red", "FAIL", true), corner("9", "blue", "PASS", true)])).toEqual([]);
  });
});

describe("parseKg", () => {
  it.each([
    ["", null],
    ["  ", null],
    ["60", 60],
    ["60,5", 60.5],
    [" 48.256 ", 48.26],
    ["abc", undefined],
    ["-3", undefined],
    ["0", undefined],
    ["1500", undefined],
  ])("%j → %j", (text, kg) => {
    expect(parseKg(text)).toBe(kg);
  });
});

describe("API cân", () => {
  const summaryWire = { day: 1, date: "2026-12-12", committed: false, saved_at: "2026-12-12T01:00:00Z", mats: 2, matches: 3, stats: {} };

  it("listWeighDays đổi saved_at → savedAt; lịch chưa công bố thì null", async () => {
    http.get.mockResolvedValueOnce([summaryWire]).mockResolvedValueOnce(null);
    expect(await listWeighDays("15")).toEqual([{ day: 1, date: "2026-12-12", committed: false, savedAt: "2026-12-12T01:00:00Z", mats: 2, matches: 3, stats: {} }]);
    expect(await listWeighDays("15")).toBeNull();
    expect(http.get).toHaveBeenCalledWith("/admin/events/15/weigh-in/days");
  });

  it("getWeighDay đổi góc có người và góc chờ sang camelCase, id thành chuỗi", async () => {
    const base = { match_id: 9, bout: 1, round_label: "Tứ kết", category_id: 5, category_name: "Nam 50kg", age_group: "U18", limit_kg: 50, match_finished: false };
    http.get.mockResolvedValueOnce({
      summary: summaryWire,
      corners: [
        { ...base, corner: "red", tbd: false, entry_id: 3, name: "An", unit: "Hà Nội", unit_short: "HNO", gender: "M", entry: { time: "07:00", kg: "49.5", status: "PASS", committed: false } },
        { ...base, corner: "blue", tbd: true, placeholder: "Thắng trận 2" },
      ],
    });
    const { summary, corners } = await getWeighDay("15", 1);
    expect(summary.savedAt).toBe("2026-12-12T01:00:00Z");
    expect(corners[0]).toMatchObject({ matchId: "9", categoryId: "5", tbd: false, entryId: 3, unitShort: "HNO", limitKg: 50 });
    expect(corners[1]).toMatchObject({ corner: "blue", tbd: true, placeholder: "Thắng trận 2" });
    expect(http.get).toHaveBeenCalledWith("/admin/events/15/weigh-in/days/1");
  });

  it("saveWeighEntries chỉ gửi trường đã đổi; ô trống là xóa, số gõ dở không gửi", async () => {
    http.patch.mockResolvedValueOnce(undefined);
    await saveWeighEntries("15", 1, { 3: { time: "", kg: "60,5" }, 4: { kg: "6x", status: "FAIL" } });
    expect(http.patch).toHaveBeenCalledWith("/admin/events/15/weigh-in/days/1/entries", {
      entries: [
        { registration_id: 3, weigh_time: null, weight_kg: 60.5 },
        { registration_id: 4, status: "FAIL" },
      ],
    });
  });

  it("commitWeighDay trả số trận còn giữ chờ", async () => {
    http.post.mockResolvedValueOnce({ held: 2 });
    expect(await commitWeighDay("15", 1)).toBe(2);
    expect(http.post).toHaveBeenCalledWith("/admin/events/15/weigh-in/days/1/commit");
  });
});
