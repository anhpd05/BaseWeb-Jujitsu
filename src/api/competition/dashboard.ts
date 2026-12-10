// competition · tổng quan BTC của một giải. BE chưa có route tổng quan nên số liệu tính từ danh sách hồ sơ đăng ký thật
// (GET /admin/events/:eventId/registrations, cùng cache với màn duyệt hồ sơ).
import type { PersonDTO, RegistrationDTO } from "./registrations";

export type DashboardSummary = {
  /** Distinct people (team members included) with any active registration. */
  athletes: number;
  approvedAthletes: number;
  clubs: number;
  /** Pending entries (a team counts once) and the people in them. */
  pendingEntries: number;
  pendingPeople: number;
  totalRegistrations: number;
};

// Một người: ưu tiên số CCCD; không có thì CLB + họ tên + ngày sinh (response đăng ký không có id VĐV).
const personKey = (unitId: number, p: PersonDTO) => (p.cccd ? `cccd:${p.cccd}` : `${unitId}|${p.fullName}|${p.dob ?? ""}`);
const peopleOf = (r: RegistrationDTO) => [r.athlete, ...r.members].map((p) => personKey(r.unit.id, p));

// Đếm số liệu tổng quan từ hồ sơ đăng ký của giải (một dòng mỗi hồ sơ, đội là dòng trưởng đội kèm thành viên).
export const summarizeRegistrations = (regs: RegistrationDTO[]): DashboardSummary => {
  const pending = regs.filter((r) => r.status === "PENDING");
  return {
    athletes: new Set(regs.flatMap(peopleOf)).size,
    approvedAthletes: new Set(regs.filter((r) => r.status === "CONFIRMED").flatMap(peopleOf)).size,
    clubs: new Set(regs.map((r) => r.unit.id)).size,
    pendingEntries: pending.length,
    pendingPeople: pending.reduce((n, r) => n + 1 + r.members.length, 0),
    totalRegistrations: regs.length,
  };
};

export type UnitCount = { id: number; name: string; shortName: string; athletes: number };

export type RegistrationBreakdown = {
  /** Approved people by gender (male + female = approvedAthletes of the summary). */
  male: number;
  female: number;
  /** Units with the most approved people, most first (at most 5). */
  topUnits: UnitCount[];
};

// Người đã duyệt theo giới tính và theo đơn vị; một người đếm một lần (cùng khóa người với summarizeRegistrations).
export const breakdownRegistrations = (regs: RegistrationDTO[]): RegistrationBreakdown => {
  const seen = new Set<string>();
  const units = new Map<number, UnitCount>();
  let male = 0;
  let female = 0;
  for (const r of regs) {
    if (r.status !== "CONFIRMED") continue;
    for (const p of [r.athlete, ...r.members]) {
      const key = personKey(r.unit.id, p);
      if (seen.has(key)) continue;
      seen.add(key);
      if (p.gender === "M") male++;
      else female++;
      const u = units.get(r.unit.id) ?? { id: r.unit.id, name: r.unit.name, shortName: r.unit.shortName, athletes: 0 };
      u.athletes++;
      units.set(r.unit.id, u);
    }
  }
  const topUnits = [...units.values()].sort((a, b) => b.athletes - a.athletes || a.name.localeCompare(b.name, "vi")).slice(0, 5);
  return { male, female, topUnits };
};
