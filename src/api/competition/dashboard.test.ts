import { describe, expect, it } from "vitest";
import { breakdownRegistrations, summarizeRegistrations } from "./dashboard";
import type { PersonDTO, RegistrationDTO } from "./registrations";

const person = (fullName: string, over: Partial<PersonDTO> = {}): PersonDTO => ({
  fullName,
  gender: "M",
  dob: "2010-01-01",
  cccd: "",
  cccdFront: null,
  cccdBack: null,
  avatar: null,
  ...over,
});
const unit = (id: number, name: string) => ({ id, name, shortName: name.slice(0, 3).toUpperCase(), color: "red" });
const reg = (over: Partial<RegistrationDTO>): RegistrationDTO =>
  ({ id: 1, status: "CONFIRMED", athlete: person("A"), members: [], isTeam: false, unit: unit(1, "Hà Nội"), ...over }) as RegistrationDTO;

// Một VĐV thi hai hạng mục (cùng CCCD), một đội chờ duyệt có 2 thành viên, một người bị loại ở CLB khác.
const regs = [
  reg({ athlete: person("An", { cccd: "001" }) }),
  reg({ athlete: person("An", { cccd: "001" }) }),
  reg({ athlete: person("Bình", { gender: "F" }) }),
  reg({ status: "PENDING", isTeam: true, athlete: person("Cường"), members: [person("Dũng"), person("Em")] }),
  reg({ status: "DISQUALIFIED", athlete: person("Giang"), unit: unit(2, "Đà Nẵng") }),
];

describe("summarizeRegistrations", () => {
  it("đếm người không trùng, CLB, hồ sơ chờ duyệt theo đội và theo người", () => {
    expect(summarizeRegistrations(regs)).toEqual({
      athletes: 6,
      approvedAthletes: 2,
      clubs: 2,
      pendingEntries: 1,
      pendingPeople: 3,
      totalRegistrations: 5,
    });
  });

  it("danh sách rỗng thì mọi số bằng 0", () => {
    expect(Object.values(summarizeRegistrations([]))).toEqual([0, 0, 0, 0, 0, 0]);
  });
});

describe("breakdownRegistrations", () => {
  it("chỉ đếm người đã duyệt, mỗi người một lần, theo giới tính và đơn vị", () => {
    expect(breakdownRegistrations(regs)).toEqual({
      male: 1,
      female: 1,
      topUnits: [{ id: 1, name: "Hà Nội", shortName: "HÀ ", athletes: 2 }],
    });
  });

  it("xếp đơn vị nhiều người trước, bằng nhau thì theo tên, tối đa 5 đơn vị", () => {
    const many = ["Huế", "An Giang", "Cần Thơ", "Bắc Ninh", "Đồng Nai", "Gia Lai"].map((name, i) =>
      reg({ athlete: person(`VĐV ${i}`), unit: unit(i + 10, name) }),
    );
    many.push(reg({ athlete: person("Thêm"), unit: unit(10, "Huế") }));
    expect(breakdownRegistrations(many).topUnits.map((u) => u.name)).toEqual(["Huế", "An Giang", "Bắc Ninh", "Cần Thơ", "Đồng Nai"]);
  });
});
