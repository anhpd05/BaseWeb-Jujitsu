import { describe, expect, it, vi } from "vitest";
import type { RegistrationDTO } from "./registrations";

const person = (fullName: string) => ({ fullName, gender: "M" as const, dob: "2000-01-01", cccd: "", cccdFront: null, cccdBack: null, avatar: null });
const reg = (over: Partial<RegistrationDTO> & { catId: string }): RegistrationDTO =>
  ({ id: 1, status: "CONFIRMED", athlete: person("A"), members: [], isTeam: false, unit: { id: 1, name: "CLB 1", shortName: "C1", color: "red" }, category: { id: over.catId }, ...over }) as RegistrationDTO;

vi.mock("./registrations", () => ({
  listRegistrations: vi.fn(async () => [
    reg({ catId: "17", athlete: person("Một") }),
    reg({ catId: "17", status: "PENDING", athlete: person("Chờ duyệt") }),
    reg({ catId: "18", athlete: person("Hạng khác") }),
    reg({ catId: "17", isTeam: true, athlete: person("Trưởng"), members: [person("Thành viên")] }),
  ]),
}));

describe("listApproved", () => {
  it("chỉ lấy hồ sơ CONFIRMED của đúng hạng mục, đội gồm trưởng nhóm và thành viên", async () => {
    const { listApproved } = await import("./categories");
    const people = await listApproved("11", "17");
    expect(people.map((p) => [p.name, p.role])).toEqual([
      ["Một", "Cá nhân"],
      ["Trưởng", "Trưởng nhóm"],
      ["Thành viên", "Thành viên"],
    ]);
  });
});
