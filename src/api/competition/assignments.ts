// competition · phân công trọng tài kiểu mma: xem ghế từng trận và bốc thăm giám định tại trận.
// Hợp đồng BE: BE-Jujitsu/apps/competition/src/features/referee-assignments/context.md (route /admin/..., snake_case).
import { competition } from "@/lib/http";
import type { Gender, MatchStatus, SeatRole } from "@/types/domain";
import type { ISideResponse, Side } from "./matches";
import { listEventReferees, type EventRefereeDTO } from "./referees";
import { toLocalDateTimeOrNull } from "./wire";

export const SEAT_ROLES: SeatRole[] = ["J1", "J2", "J3", "REF"];
export const ROLE_LABEL: Record<SeatRole, string> = { J1: "J1", J2: "J2", J3: "J3", REF: "TT đài" };

export type AssignMatch = {
  id: string;
  bout: number | null;
  time: string | null;
  roundLabel: string;
  categoryName: string;
  /** "Ne-Waza · Nam · 66 kg · O18" */
  info: string;
  red: Side;
  blue: Side;
  status: MatchStatus;
  /** Đã hoặc đang đấu: không bốc thăm nữa. */
  locked: boolean;
  athleteUnitIds: number[];
  /** Id trọng tài của giải đang ngồi từng ghế; null = ghế trống. */
  seats: Record<SeatRole, string | null>;
};

export type AssignSlot = {
  slotId: string;
  name: string;
  day: number;
  startTime: string;
  endTime: string;
  matches: AssignMatch[];
};

export type Assignment = {
  /** Vì sao chưa phân công được (nếu có). */
  blocked: "no-schedule" | "no-referees" | null;
  publishedAt: string | null;
  days: { day: number; date: string }[];
  slots: AssignSlot[];
  /** Tổng ghế và ghế đã có người của cả giải (dải số liệu). */
  totals: { seats: number; filled: number };
  referees: EventRefereeDTO[];
};

/** Kết quả bốc thăm ba giám định cho một trận (đã ghi vào trận). */
export type DrawResult = {
  matchId: string;
  refereeId: string;
  judges: Record<"J1" | "J2" | "J3", string>;
  /** Tỉ lệ trúng (0–1) của từng người trong nhóm ứng viên, theo id trọng tài của giải. */
  chances: { refereeId: string; chance: number }[];
};

/** Một trận trên màn phân công như BE trả. */
interface IAssignMatchResponse {
  id: number;
  bout: number | null;
  time: string | null;
  round_label: string;
  category_name: string;
  discipline: string;
  gender: Gender | null;
  weight_class: string | null;
  age_group: string;
  status: MatchStatus;
  locked: boolean;
  red: ISideResponse;
  blue: ISideResponse;
  athlete_club_ids: number[];
  seats: Record<SeatRole, { referee_id: number | null; source: "AUTO" | "MANUAL" }>;
}

/** Một sàn trên màn phân công như BE trả. */
interface IAssignSlotResponse {
  id: number;
  name: string;
  day: number;
  start_time: string;
  end_time: string;
  matches: IAssignMatchResponse[];
}

/** Màn phân công một ngày như BE trả. */
interface IAssignmentResponse {
  blocked: Assignment["blocked"];
  published_at: string | null;
  days: Assignment["days"];
  slots: IAssignSlotResponse[];
  totals: Assignment["totals"];
}

/** Kết quả bốc thăm như BE trả. */
interface IDrawResponse {
  match_id: number;
  referee_id: number;
  judges: Record<"J1" | "J2" | "J3", number>;
  chances: { referee_id: number; chance: number }[];
  saved: boolean;
}

const GENDER_LABEL: Record<Gender, string> = { M: "Nam", F: "Nữ" };

// Id số của BE sang id chuỗi của màn; null giữ nguyên.
const idOrNull = (id: number | null) => (id === null ? null : String(id));

// Dòng mô tả hạng mục của trận: "Ne-Waza · Nam · 66 kg · O18".
function describeCategory(m: IAssignMatchResponse): string {
  const gender = m.gender ? GENDER_LABEL[m.gender] : "Hỗn hợp";
  const weight = m.weight_class ? `${m.weight_class} kg` : "không chia kg";
  return `${m.discipline} · ${gender} · ${weight} · ${m.age_group}`;
}

// Một góc đấu của BE sang Side (CLB của BE là "đơn vị" của màn).
const toSide = (s: ISideResponse): Side => ({ name: s.name, unit: s.club, unitShort: s.club_short, unitId: s.club_id, year: s.year, known: s.known, state: s.state });

// Đổi một trận của BE sang kiểu của màn.
function toAssignMatch(m: IAssignMatchResponse): AssignMatch {
  return {
    id: String(m.id),
    bout: m.bout,
    time: m.time,
    roundLabel: m.round_label,
    categoryName: m.category_name,
    info: describeCategory(m),
    red: toSide(m.red),
    blue: toSide(m.blue),
    status: m.status,
    locked: m.locked,
    athleteUnitIds: m.athlete_club_ids,
    seats: { J1: idOrNull(m.seats.J1.referee_id), J2: idOrNull(m.seats.J2.referee_id), J3: idOrNull(m.seats.J3.referee_id), REF: idOrNull(m.seats.REF.referee_id) },
  };
}

/** Cảnh báo cùng đơn vị: trọng tài không trung lập mà đơn vị có VĐV trong trận. */
export function sameClubWarning(m: Pick<AssignMatch, "athleteUnitIds">, ref: Pick<EventRefereeDTO, "neutral" | "unitId"> | undefined) {
  if (!ref || ref.neutral) return "";
  return ref.unitId !== null && m.athleteUnitIds.includes(ref.unitId) ? "Cùng đơn vị VĐV" : "";
}

/** Màn phân công của một ngày kèm danh sách trọng tài của giải (hai lời gọi song song). */
export const getAssignment = async (eventId: string, day: number): Promise<Assignment> => {
  const [r, referees] = await Promise.all([competition.get<IAssignmentResponse>(`/admin/events/${eventId}/referee-assignment`, { day }), listEventReferees(eventId)]);
  return {
    blocked: r.blocked,
    publishedAt: toLocalDateTimeOrNull(r.published_at),
    days: r.days,
    totals: r.totals,
    referees,
    slots: r.slots.map((s) => ({ slotId: String(s.id), name: s.name, day: s.day, startTime: s.start_time, endTime: s.end_time, matches: s.matches.map(toAssignMatch) })),
  };
};

/** Bốc thăm ba giám định cho một trận với trọng tài đài đã chọn; BE ghi luôn bốn ghế, bốc lại thì ghi đè. */
export const drawJudges = (matchId: string, refereeId: string) =>
  competition.post<IDrawResponse>(`/admin/matches/${matchId}/referee-draw`, { referee_id: Number(refereeId) }).then(
    (r): DrawResult => ({
      matchId: String(r.match_id),
      refereeId: String(r.referee_id),
      judges: { J1: String(r.judges.J1), J2: String(r.judges.J2), J3: String(r.judges.J3) },
      chances: r.chances.map((c) => ({ refereeId: String(c.referee_id), chance: c.chance })),
    }),
  );
