// competition · sơ đồ thi đấu (bốc thăm, nháp, công bố, xếp hạng). Gọi BE thật (/admin/...); đổi snake_case của BE
// sang DTO camelCase mà các màn đang dùng. Huy chương / bảng xếp hạng chưa có ở BE nên standings, table luôn null.
import { competition } from "@/lib/http";
import type { BracketType } from "@/types/domain";
import { toMatchDto, type IMatchResponse, type MatchDTO } from "./matches";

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

/** Điều chỉnh huy chương của một VĐV trên form: điểm BTC là chuỗi đang gõ ("" = theo kết quả thi đấu). */
export type MedalAdjustment = {
  entryId: number;
  eligible: boolean;
  points: string;
  override: "" | "NONE" | "WAIVED";
};

/** Một dòng điều chỉnh huy chương như BE trả và nhận. */
interface IMedalAdjustmentWire {
  registration_id: number;
  eligible: boolean;
  btc_points: number | null;
  decision: "NONE" | "WAIVED" | null;
}

/** Một VĐV trong sơ đồ như BE trả (registration_id là id hồ sơ đăng ký, club là CLB). */
interface IParticipantResponse {
  registration_id: number;
  name: string;
  year: string;
  club: string;
  club_short: string;
  club_id: number;
  color: string;
}

/** Sơ đồ như BE trả; thân rỗng khi hạng mục chưa có sơ đồ. */
export interface IBracketResponse {
  category_id: number;
  type: "KO" | "RR";
  rounds: { label: string; matches: IMatchResponse[] }[];
  participants: IParticipantResponse[];
  champion: { name: string; club: string } | null;
  final_fighting: boolean;
  same_club_pairs: string[];
}

/** Thông tin trước khi bốc thăm như BE trả. */
interface IBracketSetupResponse {
  participants: IParticipantResponse[];
  club_count: number;
  violations: string[];
}

const toParticipant = (p: IParticipantResponse): Participant => ({
  entryId: p.registration_id,
  name: p.name,
  year: p.year,
  unit: p.club,
  unitShort: p.club_short,
  unitId: p.club_id,
  color: p.color,
});

export const toBracket = (b: IBracketResponse): BracketDTO => ({
  categoryId: String(b.category_id),
  type: b.type,
  // Mọi trận trong một sơ đồ cùng hạng mục nên khóa sắp xếp hạng mục không dùng tới.
  rounds: b.rounds.map((r) => ({ label: r.label, matches: r.matches.map((m) => toMatchDto(m, 0)) })),
  participants: b.participants.map(toParticipant),
  champion: b.champion ? { name: b.champion.name, unit: b.champion.club } : null,
  finalFighting: b.final_fighting,
  standings: null,
  sameClubPairs: b.same_club_pairs,
  table: null,
});

/** null when no bracket exists yet (BE trả thân rỗng, axios đưa ra chuỗi rỗng). */
export async function getBracket(categoryId: string): Promise<BracketDTO | null> {
  const b = await competition.get<IBracketResponse | "">(`/admin/categories/${categoryId}/bracket`);
  return b ? toBracket(b) : null;
}

/** Approved entries and rule violations before drawing. */
export async function getBracketSetup(categoryId: string): Promise<BracketSetup> {
  const s = await competition.get<IBracketSetupResponse>(`/admin/categories/${categoryId}/bracket/setup`);
  return { participants: s.participants.map(toParticipant), clubCount: s.club_count, violations: s.violations };
}

/** Draws a draft bracket from the approved entries. */
export const createBracket = (categoryId: string, input: { type: BracketType; avoidSameClub: boolean }) =>
  competition.post(`/admin/categories/${categoryId}/bracket`, { type: input.type, avoid_same_club: input.avoidSameClub });

/** A published bracket goes back to draft. */
export const redrawBracket = (categoryId: string) => competition.post(`/admin/categories/${categoryId}/bracket/redraw`);

export const publishBracket = (categoryId: string) => competition.post(`/admin/categories/${categoryId}/bracket/publish`);

/** Manual KO order (entry ids, null = bye). */
export const saveKnockoutSlots = (categoryId: string, slots: (number | null)[]) => competition.put(`/admin/categories/${categoryId}/bracket/slots`, { slots });

/** Swaps red/blue of the given round-robin matches. */
export const swapRoundRobinCorners = (categoryId: string, matchIds: string[]) =>
  competition.put(`/admin/categories/${categoryId}/bracket/corners`, { match_ids: matchIds.map(Number) });

/** Điều chỉnh huy chương đã lưu của hạng mục (chỉ VĐV có thay đổi); hạng mục không có thì 404. */
export const getMedalAdjustments = async (categoryId: string): Promise<MedalAdjustment[]> =>
  (await competition.get<IMedalAdjustmentWire[]>(`/admin/categories/${categoryId}/medals`)).map((w) => ({
    entryId: w.registration_id,
    eligible: w.eligible,
    points: w.btc_points === null ? "" : String(w.btc_points),
    override: w.decision ?? "",
  }));

/** Ghi đè điều chỉnh huy chương của hạng mục; bục và tổng sắp tính lại ngay. Điểm phải là số nguyên 0–9999 (BE trả 400). */
export const saveMedalAdjustments = (categoryId: string, rows: MedalAdjustment[]) =>
  competition.put(`/admin/categories/${categoryId}/medals`, {
    rows: rows.map((r) => ({
      registration_id: r.entryId,
      eligible: r.eligible,
      btc_points: r.points.trim() === "" ? null : Number(r.points),
      decision: r.override || null,
    })),
  });
