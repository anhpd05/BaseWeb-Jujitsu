import { beforeEach, describe, expect, it, vi } from "vitest";

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), del: vi.fn() }));
vi.mock("@/lib/http", () => ({ competition: http }));

import * as referees from "./referees";
import { toLocalDateTime } from "./wire";

beforeEach(() => vi.clearAllMocks());

const profile = { id: 3, name: "Trọng Tài", level: "Quốc gia", nationality: "VN", birth_year: 1980, club_id: 1, club_name: "Hà Nội", club_short_name: "HNO" };
const eventReferee = {
  id: 20,
  referee_id: 3,
  name: "Trọng Tài",
  level: "Quốc gia",
  nationality: "VN",
  birth_year: 1980,
  club_id: 1,
  club_name: "Hà Nội",
  club_short_name: "HNO",
  club_color: null,
  is_neutral: false,
  note: "",
  created_at: "2026-12-01T01:00:00Z",
  captured_at: "2026-12-01T01:00:00Z",
  drift: { current_club_id: 2, current_club_name: "Đà Nẵng" },
};

describe("đọc trọng tài", () => {
  it("listEventReferees đổi bản chụp; thiếu màu thì dùng màu trung tính, có drift thì đổi tên trường", async () => {
    http.get.mockResolvedValueOnce([eventReferee, { ...eventReferee, id: 21, club_color: "red", drift: null }]);
    const [a, b] = await referees.listEventReferees("15");
    expect(http.get).toHaveBeenCalledWith("/admin/events/15/referees");
    expect(a).toMatchObject({ id: "20", refereeId: 3, unitShort: "HNO", color: "var(--muted)", neutral: false, createdAt: toLocalDateTime(eventReferee.created_at) });
    expect(a.drift).toEqual({ currentUnitId: 2, currentUnitName: "Đà Nẵng" });
    expect(b).toMatchObject({ color: "red", drift: null });
  });

  it("listCatalog đánh dấu ai đã ở trong giải", async () => {
    http.get.mockResolvedValueOnce([{ ...profile, in_event: true }, { ...profile, id: 4 }]);
    expect((await referees.listCatalog("15")).map((r) => [r.id, r.inEvent])).toEqual([
      [3, true],
      [4, false],
    ]);
  });

  it("listRefereeProfiles, getRefereeProfile đổi club_* thành unit*", async () => {
    http.get.mockResolvedValueOnce([profile]).mockResolvedValueOnce(profile);
    const expected = { id: 3, name: "Trọng Tài", level: "Quốc gia", nationality: "VN", birthYear: 1980, unitId: 1, unitName: "Hà Nội", unitShort: "HNO" };
    expect(await referees.listRefereeProfiles()).toEqual([expected]);
    expect(await referees.getRefereeProfile(3)).toEqual(expected);
  });

  it("getAssignments luôn trả 0 (BE tự chặn gỡ khi còn ghế)", async () => {
    expect(await referees.getAssignments("20")).toEqual({ count: 0, bouts: [] });
  });
});

describe("ghi trọng tài", () => {
  it("addReferees đổi mã lỗi BE sang câu hiển thị, mã lạ giữ nguyên", async () => {
    http.post.mockResolvedValueOnce({
      added: [{ id: 20, name: "A" }],
      failed: [
        { referee_id: 4, name: "B", error: "REFEREE_ALREADY_IN_EVENT" },
        { referee_id: 5, name: "C", error: "LẠ" },
      ],
    });
    const result = await referees.addReferees("15", [{ refereeId: 3, neutral: true, note: "x" }]);
    expect(http.post).toHaveBeenCalledWith("/admin/events/15/referees", { picks: [{ referee_id: 3, is_neutral: true, note: "x" }] });
    expect(result).toEqual({
      added: [{ id: "20", name: "A" }],
      failed: [
        { refereeId: 4, name: "B", error: "Trọng tài đã có trong giải này." },
        { refereeId: 5, name: "C", error: "LẠ" },
      ],
    });
  });

  it("hồ sơ hệ thống và bản chụp trong giải gửi đúng route, body snake_case", async () => {
    await referees.createCatalogReferee({ name: "A", unitId: 1, level: "QG", nationality: "VN", birthYear: null });
    await referees.setCatalogUnit(3, 2);
    await referees.saveRefereeProfile(3, { name: "A", level: "QG", nationality: "VN", birthYear: 1980 });
    await referees.updateSnapshot("20", { name: "A", level: "QG", nationality: "VN", unitId: null, neutral: true });
    await referees.acceptUnitDrift("20");
    await referees.removeEventReferee("20");
    expect(http.post.mock.calls).toEqual([
      ["/admin/referees", { name: "A", club_id: 1, level: "QG", nationality: "VN", birth_year: null }],
      ["/admin/event-referees/20/accept-unit"],
    ]);
    expect(http.patch.mock.calls).toEqual([
      ["/admin/referees/3", { club_id: 2 }],
      ["/admin/referees/3", { name: "A", level: "QG", nationality: "VN", birth_year: 1980 }],
      ["/admin/event-referees/20", { name: "A", level: "QG", nationality: "VN", club_id: null, is_neutral: true }],
    ]);
    expect(http.del).toHaveBeenCalledWith("/admin/event-referees/20");
  });
});
