import { beforeEach, describe, expect, it, vi } from "vitest";

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), del: vi.fn() }));
vi.mock("@/lib/http", () => ({ competition: http }));

import * as pro from "./pro";

beforeEach(() => vi.clearAllMocks());

describe("đọc dữ liệu PRO", () => {
  it("listLeagues đổi id sang chuỗi và is_active → active", async () => {
    http.get.mockResolvedValueOnce([{ id: 1, name: "ONE", kind: "PRO_EVENT", season: "2026", is_active: true, events: 3 }]);
    expect(await pro.listLeagues()).toEqual([{ id: "1", name: "ONE", kind: "PRO_EVENT", season: "2026", active: true, events: 3 }]);
    expect(http.get).toHaveBeenCalledWith("/admin/pro/leagues");
  });

  it("listProEvents đổi thẻ đấu; thiếu poster thì null", async () => {
    http.get.mockResolvedValueOnce([
      {
        id: 5,
        name: "Fight Night",
        league_id: 1,
        league_name: "ONE",
        start: "2026-12-20T19:00",
        venue: "Hà Nội",
        status: "UPCOMING",
        bouts: [{ id: 9, order: 1, red_fighter_id: 2, blue_fighter_id: 3, red_name: "A", blue_name: "B", division: "70kg", main_event: true, result: null }],
      },
    ]);
    const [event] = await pro.listProEvents();
    expect(event).toMatchObject({ id: "5", leagueId: "1", posterUrl: null });
    expect(event.bouts[0]).toEqual({ id: "9", order: 1, redId: "2", blueId: "3", redName: "A", blueName: "B", division: "70kg", mainEvent: true, result: null });
  });

  it("listFighters đổi góc BLUE/RED về chữ thường, ảnh thiếu thì null", async () => {
    const wire = { id: 2, full_name: "Võ Sĩ", nickname: null, division: "70kg", unit: "HNO", rank: 1, win: 3, loss: 1, draw: 0, is_active: true };
    http.get.mockResolvedValueOnce([
      { ...wire, corner: "BLUE", photo_url: "https://x/y.jpg" },
      { ...wire, id: 4, corner: "RED" },
    ]);
    const [blue, red] = await pro.listFighters();
    expect(blue).toMatchObject({ id: "2", name: "Võ Sĩ", corner: "blue", active: true, photoUrl: "https://x/y.jpg" });
    expect(red).toMatchObject({ id: "4", corner: "red", photoUrl: null });
  });

  it("listRankings đổi dòng xếp hạng, fighter_id null giữ null", async () => {
    http.get.mockResolvedValueOnce([
      { id: 1, code: "70", label: "70kg", updated: "2026-12-01", published_at: null, rows: [{ id: 7, fighter_id: null, name: "A", unit: "HNO", points: 10, move: -1 }, { id: 8, fighter_id: 2, name: "B", unit: "HCM", points: 8, move: 2 }] },
    ]);
    const [table] = await pro.listRankings();
    expect(table.publishedAt).toBeNull();
    expect(table.rows.map((r) => [r.id, r.fighterId])).toEqual([
      ["7", null],
      ["8", "2"],
    ]);
  });

  it("getPointRules đổi factor_note", async () => {
    http.get.mockResolvedValueOnce({ rules: [["Thắng KO", "10"]], factor_note: "x1.5 main event" });
    expect(await pro.getPointRules()).toEqual({ rules: [["Thắng KO", "10"]], factorNote: "x1.5 main event" });
  });
});

describe("ghi dữ liệu PRO", () => {
  it("saveLeague: có id thì PATCH, không có thì POST, cùng body snake_case", async () => {
    const input = { name: "ONE", kind: "PRO_ROAD" as const, season: "2026", active: false };
    const body = { name: "ONE", kind: "PRO_ROAD", season: "2026", is_active: false };
    await pro.saveLeague("a/1", input);
    await pro.saveLeague(null, input);
    expect(http.patch).toHaveBeenCalledWith("/admin/pro/leagues/a%2F1", body);
    expect(http.post).toHaveBeenCalledWith("/admin/pro/leagues", body);
  });

  it("saveProEvent và saveFighter gửi id số, góc chữ hoa", async () => {
    await pro.saveProEvent(null, { name: "N", leagueId: "1", start: "2026-12-20T19:00", venue: "HN", posterUrl: null, status: "LIVE" });
    expect(http.post).toHaveBeenCalledWith("/admin/pro/events", { name: "N", league_id: 1, start: "2026-12-20T19:00", venue: "HN", poster_url: null, status: "LIVE" });
    await pro.saveFighter("2", { name: "A", nickname: null, division: "70kg", unit: "HNO", corner: "blue", rank: null, win: 0, loss: 0, draw: 0, active: true, photoUrl: null });
    expect(http.patch).toHaveBeenCalledWith("/admin/pro/fighters/2", expect.objectContaining({ full_name: "A", corner: "BLUE", is_active: true }));
  });

  it("thẻ đấu: thêm, xóa, đổi thứ tự, ghi và xóa kết quả", async () => {
    await pro.addBout("5", { redId: "2", blueId: "3", mainEvent: false });
    await pro.moveBout("5", "9", -1);
    await pro.setBoutResult("5", "9", { winner: "RED", method: "KO" });
    await pro.setBoutResult("5", "9", null);
    await pro.deleteBout("5", "9");
    expect(http.post).toHaveBeenCalledWith("/admin/pro/events/5/bouts", { red_fighter_id: 2, blue_fighter_id: 3, main_event: false });
    expect(http.post).toHaveBeenCalledWith("/admin/pro/events/5/bouts/9/move", { dir: -1 });
    expect(http.put).toHaveBeenNthCalledWith(1, "/admin/pro/events/5/bouts/9/result", { winner: "RED", method: "KO" });
    expect(http.put).toHaveBeenNthCalledWith(2, "/admin/pro/events/5/bouts/9/result", { winner: null, method: null });
    expect(http.del).toHaveBeenCalledWith("/admin/pro/events/5/bouts/9");
  });

  it("bảng xếp hạng: tạo, tính lại, công khai, sửa điểm, thêm và gỡ dòng; xóa league, event, võ sĩ", async () => {
    await pro.createRanking({ code: "70", label: "70kg" });
    await pro.recalculateRanking("1");
    await pro.publishRanking("1", true);
    await pro.setRankPoints("1", "7", 12);
    await pro.addRankRow("1", "2");
    await pro.removeRankRow("1", "7");
    await pro.deleteLeague("1");
    await pro.deleteProEvent("5");
    await pro.deleteFighter("2");
    expect(http.post.mock.calls).toEqual([
      ["/admin/pro/rankings", { code: "70", label: "70kg" }],
      ["/admin/pro/rankings/1/recalculate"],
      ["/admin/pro/rankings/1/publish", { published: true }],
      ["/admin/pro/rankings/1/rows", { fighter_id: 2 }],
    ]);
    expect(http.patch).toHaveBeenCalledWith("/admin/pro/rankings/1/rows/7", { points: 12 });
    expect(http.del.mock.calls.map(([path]) => path)).toEqual(["/admin/pro/rankings/1/rows/7", "/admin/pro/leagues/1", "/admin/pro/events/5", "/admin/pro/fighters/2"]);
  });
});
