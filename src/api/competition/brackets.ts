// competition · sơ đồ thi đấu (bốc thăm, nháp, công bố, xếp hạng).
import { competition } from "@/api/gateway";
import type { BracketType } from "@/types/domain";
import type { MatchDTO } from "./matches";

export type Participant = {
  entryId: number;
  name: string;
  year: string;
  unit: string;
  unitShort: string;
  unitId: number;
  color: string;
};

export type StandingRow = Participant & {
  rank: 1 | 2 | 3;
  medal: "Vàng" | "Bạc" | "Đồng";
  tie: string;
  points: string;
};

export type BracketDTO = {
  categoryId: string;
  type: "KO" | "RR";
  /** KO rounds include BYE boxes; RR rounds only real matches. */
  rounds: { label: string; matches: MatchDTO[] }[];
  participants: Participant[];
  /** KO only: final winner, or null while the final is pending. */
  champion: { name: string; unit: string } | null;
  finalFighting: boolean;
  /** Final standings once the category is finished. */
  standings: StandingRow[] | null;
  /** Draft review: first-round pairs from the same club ("HN: A – B"). */
  sameClubPairs: string[];
  /** Round-robin table (points/wins/losses/score diff) once the category is finished. */
  table: { entryId: number; pts: number; w: number; l: number; diff: number }[] | null;
};

export type BracketSetup = {
  participants: Participant[];
  clubCount: number;
  violations: string[];
};

export type MedalAdjustment = {
  entryId: number;
  eligible: boolean;
  points: string;
  override: "" | "NONE" | "WAIVED";
};

/** null when no bracket exists yet. */
export const getBracket = (categoryId: string) => competition.get<BracketDTO | null>(`/categories/${categoryId}/bracket`);

/** Approved entries and rule violations before drawing. */
export const getBracketSetup = (categoryId: string) => competition.get<BracketSetup>(`/categories/${categoryId}/bracket/setup`);

/** Draws a draft bracket from the approved entries. */
export const createBracket = (categoryId: string, input: { type: BracketType; avoidSameClub: boolean }) => competition.post(`/categories/${categoryId}/bracket`, input);

/** A published bracket goes back to draft. */
export const redrawBracket = (categoryId: string) => competition.post(`/categories/${categoryId}/bracket/redraw`);

export const publishBracket = (categoryId: string) => competition.post(`/categories/${categoryId}/bracket/publish`);

/** Manual KO order (entry ids, null = bye). */
export const saveKnockoutSlots = (categoryId: string, slots: (number | null)[]) => competition.put(`/categories/${categoryId}/bracket/slots`, { slots });

/** Swaps red/blue of the given round-robin matches. */
export const swapRoundRobinCorners = (categoryId: string, matchIds: string[]) => competition.put(`/categories/${categoryId}/bracket/corners`, { matchIds });

/** BTC eligibility / points / overrides. (Mock: accepted, not applied.) */
export const saveMedalAdjustments = (categoryId: string, rows: MedalAdjustment[]) => competition.put(`/categories/${categoryId}/medals`, { rows });
