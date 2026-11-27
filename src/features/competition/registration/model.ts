import { ageAt, formatDate, formatDateTime, genderLabel, initials, maskId } from "@/lib/format";
import type { BadgeTone } from "@/components/ui";
import type { RegistrationStatus } from "@/types/domain";
import type { PersonDTO, RegistrationDTO } from "@/api/competition/registrations";

// Pure view-model helpers: DTO -> what the screens display. No React, easy to unit test.

export const STATUS_BADGE: Record<RegistrationStatus, { label: string; tone: BadgeTone }> = {
  PENDING: { label: "Chờ duyệt", tone: "pending" },
  CONFIRMED: { label: "Đã duyệt", tone: "ok" },
  DISQUALIFIED: { label: "Đã loại", tone: "red" },
};

export type Warning = { text: string; severe: boolean };

function ageRange(min: number | null, max: number | null) {
  if (min == null && max == null) return "Không giới hạn tuổi";
  if (min == null) return `≤ ${max} tuổi`;
  if (max == null) return `≥ ${min} tuổi`;
  return `${min}–${max} tuổi`;
}

/** Data problems BTC should look at before approving. They warn, they never block. */
export function warningsOf(r: RegistrationDTO): Warning[] {
  const out: Warning[] = [];
  const age = ageAt(r.athlete.dob, r.eventStart);
  const { ageMin, ageMax } = r.category;
  if (!r.athlete.dob) out.push({ text: "Thiếu ngày sinh", severe: true });
  else if (age != null && ((ageMax != null && age > ageMax) || (ageMin != null && age < ageMin)))
    out.push({ text: `Tuổi tại giải ${age} ngoài ${ageRange(ageMin, ageMax)}`, severe: true });
  if (r.otherEntries.length) out.push({ text: `Đăng ký ${r.otherEntries.length + 1} nội dung`, severe: false });
  return out;
}

export const personView = (p: PersonDTO) => ({
  name: p.fullName,
  initials: initials(p.fullName),
  gender: genderLabel(p.gender),
  year: p.dob ? p.dob.slice(0, 4) : "—",
  cccd: maskId(p.cccd),
});

/** Everything a registration row / dialog shows. */
export function registrationView(r: RegistrationDTO) {
  const age = ageAt(r.athlete.dob, r.eventStart);
  const c = r.category;
  return {
    ...personView(r.athlete),
    id: r.id,
    color: r.unit.color,
    dob: r.athlete.dob ? formatDate(r.athlete.dob) : "Chưa có",
    age: age ?? "—",
    cccdFull: r.athlete.cccd || "—",
    unit: r.unit.name,
    unitShort: r.unit.shortName,
    category: c.name,
    categoryTag: c.kg ? `${c.kg}kg` : "DUO",
    categoryMeta: `${c.disciplineName} · ${c.isTeam ? "Đội" : "Cá nhân"} · ${c.ageGroup}`,
    submitted: formatDateTime(r.registeredAt),
    hasPhoto: !!r.athlete.avatar,
    warnings: warningsOf(r),
    members: r.members.map(personView),
  };
}

export type RegistrationView = ReturnType<typeof registrationView>;

/** Pending entries, oldest first (the order BTC should work through them). */
export const pendingOldestFirst = (rows: RegistrationDTO[]) =>
  rows.filter((r) => r.status === "PENDING").sort((a, b) => (a.registeredAt < b.registeredAt ? -1 : 1));
