import { describe, expect, it } from "vitest";
import type { AthleteDTO } from "@/api/competition/athletes";
import type { MatchDTO } from "@/api/competition/matches";
import { athleteOptions, matchOptions } from "./link-options";

const match = (id: string, bout: string | null) => ({ id, bout, categoryName: "Nam 62kg", redAthleteId: 1, blueAthleteId: 2 }) as unknown as MatchDTO;
const athlete = (id: number) => ({ id, fullName: `VĐV ${id}`, unitName: "HNO" }) as unknown as AthleteDTO;
const values = (options: { value: string }[]) => options.map((o) => o.value);

describe("lựa chọn gắn nội dung", () => {
  it("chỉ liệt kê trận đã đánh số, nhưng giữ trận đang gắn dù đã bị xóa khỏi giải", () => {
    const matches = [match("10", "12"), match("11", null)];
    expect(matchOptions(matches, "").map((o) => o.label)).toEqual(["Không gắn trận", "#12 · Nam 62kg"]);
    expect(values(matchOptions(matches, "99"))).toEqual(["", "99", "10"]);
  });

  it("đã chọn trận thì chỉ còn hai VĐV của trận và VĐV đang gắn", () => {
    const athletes = [1, 2, 3, 4].map(athlete);
    expect(values(athleteOptions(athletes, undefined, ""))).toEqual(["", "1", "2", "3", "4"]);
    expect(values(athleteOptions(athletes, match("10", "12"), "3"))).toEqual(["", "1", "2", "3"]);
  });
});
