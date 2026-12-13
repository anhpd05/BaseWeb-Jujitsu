import { beforeEach, describe, expect, it, vi } from "vitest";

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn() }));
vi.mock("@/lib/http", () => ({ competition: http }));

import { getSchedule, publishSchedule, saveSchedule, type Board } from "./schedule";
import { toLocalDateTime } from "./wire";

beforeEach(() => vi.clearAllMocks());

const days = [{ day: 1, date: "2026-12-12" }];
const slotWire = { id: 4, name: "Sàn 1", day: 1, start_time: "08:00", match_minutes: 10, rest_minutes: 2, delay_minutes: 0, max_matches: null, display_order: 3, queue: [11, 12] };

// Bảng có một sàn đã ở BE (thứ tự 3) và hai sàn mới cùng ngày, một sàn mới ngày khác.
const board: Board = {
  days,
  slots: [
    { slotId: "4", name: "Sàn 1", day: 1, startTime: "08:00", matchMin: 10, restMin: 2, delayMinutes: 0, maxMatches: null, queue: ["11"], displayOrder: 3 },
    { slotId: "new-a", name: "Sàn 2", day: 1, startTime: "08:00", matchMin: 10, restMin: 2, delayMinutes: 0, maxMatches: 20, queue: ["12"] },
    { slotId: "new-b", name: "Sàn 3", day: 1, startTime: "13:00", matchMin: 10, restMin: 2, delayMinutes: 5, maxMatches: null, queue: [] },
    { slotId: "new-c", name: "Sàn 1", day: 2, startTime: "08:00", matchMin: 8, restMin: 2, delayMinutes: 0, maxMatches: null, queue: [] },
  ],
};

describe("lịch thi đấu", () => {
  it("getSchedule đổi sàn sang camelCase, id trận thành chuỗi, giờ công bố về giờ địa phương", async () => {
    http.get.mockResolvedValueOnce({ days, slots: [slotWire], published_at: "2026-12-10T02:00:00Z" });
    const state = await getSchedule("15");
    expect(http.get).toHaveBeenCalledWith("/admin/events/15/schedule");
    expect(state.slots[0]).toEqual({ slotId: "4", name: "Sàn 1", day: 1, startTime: "08:00", matchMin: 10, restMin: 2, delayMinutes: 0, maxMatches: null, queue: ["11", "12"], displayOrder: 3 });
    expect(state.publishedAt).toBe(toLocalDateTime("2026-12-10T02:00:00Z"));
  });

  it("saveSchedule: sàn cũ giữ id và thứ tự, sàn mới id null và thứ tự nối tiếp theo từng ngày", async () => {
    http.put.mockResolvedValueOnce({ days, slots: [slotWire], published_at: null, warnings: ["Sàn 1 quá tải"] });
    const { state, warnings } = await saveSchedule("15", board);
    const body = http.put.mock.calls[0][1];
    expect(body.slots.map((s: { id: number | null; display_order: number }) => [s.id, s.display_order])).toEqual([
      [4, 3],
      [null, 4],
      [null, 5],
      [null, 0],
    ]);
    expect(body.slots[1]).toMatchObject({ start_time: "08:00", max_matches: 20, queue: [12] });
    expect(state.publishedAt).toBeNull();
    expect(warnings).toEqual(["Sàn 1 quá tải"]);
  });

  it("publishSchedule gửi bảng, phạm vi và ngày", async () => {
    http.post.mockResolvedValueOnce({ ok: true, written: 2, renumbered: 2 });
    expect(await publishSchedule("15", board, "day", 1)).toEqual({ ok: true, written: 2, renumbered: 2 });
    expect(http.post).toHaveBeenCalledWith("/admin/events/15/schedule/publish", expect.objectContaining({ scope: "day", day: 1 }));
  });
});
