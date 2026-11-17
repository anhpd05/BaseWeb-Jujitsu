// competition · phân công trọng tài theo sàn: roster, vai cố định, ghế từng trận, đề xuất tự động, duyệt chính thức.
import { competition } from "@/api/gateway";
import type { FixedRole, Match, Seat, SeatRole } from "@/types/domain";
import type { Side } from "./matches";
import type { EventRefereeDTO } from "./referees";

export const SEAT_ROLES: SeatRole[] = ["J1", "J2", "J3", "REF"];
export const ROLE_LABEL: Record<SeatRole | FixedRole, string> = {
  J1: "J1",
  J2: "J2",
  J3: "J3",
  REF: "TT đài",
  MAT: "Trưởng sàn",
  VAR: "Checkvar",
};

export type Roster = { members: string[]; approved: boolean; stale: string[] };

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
  status: Match["status"];
  /** Played or playing: seats are protected. */
  locked: boolean;
  athleteUnitIds: number[];
  fixed: Record<FixedRole, string | null>;
  seats: Record<SeatRole, Seat>;
};

export type AssignSlot = {
  slotId: string;
  name: string;
  day: number;
  startTime: string;
  endTime: string;
  roster: Roster;
  matches: AssignMatch[];
};

export type Assignment = {
  /** Why assignment is not possible yet, if so. */
  blocked: "no-schedule" | "no-referees" | null;
  publishedAt: string | null;
  days: { day: number; date: string }[];
  slots: AssignSlot[];
  /** Seat totals over the whole event (signature band). */
  totals: { seats: number; filled: number; approved: number };
  referees: EventRefereeDTO[];
};

export type FixedInput = {
  role: FixedRole;
  who: string;
  whole: boolean;
  from: number;
  to: number;
  clear: boolean;
};

export type FixedResult = {
  changed: string[];
  skipped: string[];
  same: string[];
  warns: string[];
};

export type SeatDrafts = Record<string, Partial<Record<SeatRole, string | null>>>;

export type ProposalMode = "fill_empty" | "keep_manual" | "reassign_all";

export type MissingReason = "NO_CANDIDATES" | "INSUFFICIENT_REFEREES" | "SEARCH_LIMIT";

export type Proposal = {
  day: number;
  slots: string[];
  mode: ProposalMode;
  assign: Record<string, Partial<Record<SeatRole, { rid: string | null; kind: "new" | "kept" }>>>;
  missing: {
    matchId: string;
    bout: string;
    role: SeatRole;
    reason: MissingReason;
  }[];
  warnings: string[];
  skipped: string[];
  matched: number;
  total: number;
  newSeats: number;
  keptSeats: number;
  /** Minute of 09:xx when it was computed. */
  minute: string;
};

export type OfficialResult = {
  slots: number;
  approved: number;
  matches: number;
  skipped: number;
  empty: string;
  drift: string;
};

/** Same-club warning: a non-neutral referee whose unit has an athlete in the match. */
export function sameClubWarning(m: Pick<AssignMatch, "athleteUnitIds">, ref: Pick<EventRefereeDTO, "neutral" | "unitId"> | undefined) {
  if (!ref || ref.neutral) return "";
  return m.athleteUnitIds.includes(ref.unitId) ? "Cùng đơn vị VĐV" : "";
}

export const getAssignment = (eventId: string, day: number) => competition.get<Assignment>(`/events/${eventId}/assignment`, { day });

/** Saves and approves the referee list of a mat. */
export const saveRoster = (slotId: string, members: string[]) => competition.put(`/slots/${slotId}/roster`, { members });

/** Sets/clears a fixed role over the whole mat or a range of its matches. */
export const applyFixed = (eventId: string, slotId: string, p: FixedInput) => competition.post<FixedResult>(`/slots/${slotId}/fixed`, { eventId, ...p });

/** Hand edits; edited seats go back to "not officially approved". Returns the number of matches saved. */
export const saveSeats = (drafts: SeatDrafts) => competition.put<number>("/matches/seats", { drafts });

/** Computes seat proposals for the chosen mats (an async job on the real backend). */
export const computeProposal = (eventId: string, day: number, slotIds: string[], mode: ProposalMode) =>
  competition.post<Proposal>("/assignment/proposals", {
    eventId,
    day,
    slotIds,
    mode,
  });

/** Writes the proposal (with BTC overrides) into the saved draft. */
export const approveProposal = (p: Proposal, overrides: Record<string, string | null>) => competition.post("/assignment/proposals/approve", { proposal: p, overrides });

/** Approves every seat of SCHEDULED matches on the chosen mats. */
export const approveOfficial = (slotIds: string[]) => competition.post<OfficialResult>("/assignment/official", { slotIds });
