import { beforeEach, describe, expect, it, vi } from "vitest";

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("@/lib/http", () => ({ competition: http }));

import { drawJudges, getAssignment, sameClubWarning } from "./assignments";

beforeEach(() => vi.clearAllMocks());

const side = (name: string, clubId: number) => ({ name, club: "CLB", club_short: "C", club_id: clubId, year: "2010", known: true, state: null });
const seat = (id: number | null) => ({ referee_id: id, source: "AUTO" as const });
const match = {
  id: 9,
  bout: 5,
  time: "08:20",
  round_label: "Tứ kết",
  category_name: "Nam 50kg",
  discipline: "Fighting",
  gender: "M",
  weight_class: "50",
  age_group: "U18",
  status: "SCHEDULED",
  locked: false,
  red: side("A", 1),
  blue: side("B", 2),
  athlete_club_ids: [1, 2],
  seats: { J1: seat(20), J2: seat(null), J3: seat(null), REF: seat(21) },
};

describe("sameClubWarning", () => {
  const m = { athleteUnitIds: [1, 2] };
  it.each([
    [{ neutral: false, unitId: 1 }, "Cùng đơn vị VĐV"],
    [{ neutral: false, unitId: 3 }, ""],
    [{ neutral: true, unitId: 1 }, ""],
    [{ neutral: false, unitId: null }, ""],
    [undefined, ""],
  ])("trọng tài %j → %j", (ref, text) => expect(sameClubWarning(m, ref)).toBe(text));
});

describe("phân công", () => {
  it("getAssignment gọi song song màn phân công và trọng tài của giải, đổi trận sang kiểu của màn", async () => {
    http.get.mockImplementation(async (path: string) =>
      path.endsWith("/referees")
        ? []
        : {
            blocked: null,
            published_at: null,
            days: [{ day: 1, date: "2026-12-12" }],
            totals: { seats: 4, filled: 2 },
            slots: [{ id: 4, name: "Sàn 1", day: 1, start_time: "08:00", end_time: "10:40", matches: [match, { ...match, id: 10, gender: null, weight_class: null }] }],
          },
    );
    const a = await getAssignment("15", 1);
    expect(http.get).toHaveBeenCalledWith("/admin/events/15/referee-assignment", { day: 1 });
    expect(a.slots[0]).toMatchObject({ slotId: "4", endTime: "10:40" });
    const [m1, m2] = a.slots[0].matches;
    expect(m1).toMatchObject({ id: "9", info: "Fighting · Nam · 50 kg · U18", athleteUnitIds: [1, 2], seats: { J1: "20", J2: null, J3: null, REF: "21" } });
    expect(m1.red).toEqual({ name: "A", unit: "CLB", unitShort: "C", unitId: 1, year: "2010", known: true, state: null });
    expect(m2.info).toBe("Fighting · Hỗn hợp · không chia kg · U18");
  });

  it("drawJudges đổi id số sang chuỗi", async () => {
    http.post.mockResolvedValueOnce({ match_id: 9, referee_id: 21, judges: { J1: 1, J2: 2, J3: 3 }, chances: [{ referee_id: 1, chance: 0.5 }], saved: true });
    expect(await drawJudges("9", "21")).toEqual({ matchId: "9", refereeId: "21", judges: { J1: "1", J2: "2", J3: "3" }, chances: [{ refereeId: "1", chance: 0.5 }] });
    expect(http.post).toHaveBeenCalledWith("/admin/matches/9/referee-draw", { referee_id: 21 });
  });
});
