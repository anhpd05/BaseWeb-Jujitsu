import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ get: vi.fn(), download: vi.fn(async () => undefined) }));
vi.mock("@/lib/http", () => ({ scoring: { get: mocks.get } }));
vi.mock("@/lib/xlsx", () => ({ downloadXlsx: mocks.download }));

import { exportScoreHistory, toScoreSheetRows, type IDayScores } from "./scores";

beforeEach(() => vi.clearAllMocks());

const line = (tech: number) => ({ tech, win: 10, pen: 0, fin: 0 });
const day: IDayScores = {
  eventName: "Giải X",
  day: 1,
  date: "2026-12-12",
  matches: [
    {
      slot: "Sàn 1",
      bout: 3,
      category: "Nam 62kg",
      round: "Tứ kết",
      red: "A",
      blue: "B",
      result: { winCorner: "RED", resultType: "KO", finishRound: 2, finishTime: "01:30", description: null },
      rounds: [
        { round: 1, judges: [{ judge: "J1", approved: true, red: line(2), blue: line(1) }, { judge: "J2", approved: false, red: line(0), blue: line(0) }] },
      ],
    },
    { slot: "Sàn 2", bout: 4, category: "Nữ 50kg", round: "Bán kết", red: "C", blue: "D", result: null, rounds: [] },
  ],
};

describe("toScoreSheetRows", () => {
  it("mỗi phiếu một dòng; trận chưa có phiếu vẫn có một dòng trống phần điểm", () => {
    const rows = toScoreSheetRows(day);
    expect(rows).toHaveLength(3);
    expect(rows[0]).toEqual(["Sàn 1", 3, "Nam 62kg", "Tứ kết", "A", "B", "Đỏ thắng · KO · hiệp 2 · 01:30", 1, "J1", "Đã duyệt", 2, 10, 0, 0, 1, 10, 0, 0]);
    expect(rows[1].slice(8, 10)).toEqual(["J2", "Không nộp"]);
    expect(rows[2].slice(0, 7)).toEqual(["Sàn 2", 4, "Nữ 50kg", "Bán kết", "C", "D", ""]);
    expect(rows[2].slice(7).every((v) => v === null)).toBe(true);
    expect(rows.every((r) => r.length === 18)).toBe(true);
  });
});

describe("exportScoreHistory", () => {
  it("đọc phiếu cả ngày từ scoring rồi tải một file, trả số ngày", async () => {
    mocks.get.mockResolvedValueOnce(day);
    expect(await exportScoreHistory("15", 1)).toBe(1);
    expect(mocks.get).toHaveBeenCalledWith("/admin/events/15/scores/days/1");
    expect(mocks.download).toHaveBeenCalledWith("lich-su-diem-giai-15-ngay-1.xlsx", [
      expect.objectContaining({ name: "Ngày 1 (2026-12-12)", rows: toScoreSheetRows(day) }),
    ]);
  });

  it("scoring báo lỗi (lịch chưa công bố) thì không tải file", async () => {
    mocks.get.mockRejectedValueOnce(new Error("SCHEDULE_NOT_PUBLISHED"));
    await expect(exportScoreHistory("15", 1)).rejects.toThrow("SCHEDULE_NOT_PUBLISHED");
    expect(mocks.download).not.toHaveBeenCalled();
  });
});
