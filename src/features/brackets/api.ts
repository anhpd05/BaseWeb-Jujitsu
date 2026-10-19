import { toMatchDTO, type MatchDTO } from "@/features/matches";
import { ApiError } from "@/lib/http";
import { getMockDb, latency } from "@/lib/mock-db";
import { buildKO, makeBracket, medalsOf, personOf, winnerOf } from "@/mocks/engine";
import type { BracketType, Category, MockData, Registration } from "@/types/domain";

export type Participant = { entryId: number; name: string; year: string; unit: string; unitShort: string; unitId: number; color: string };

export type StandingRow = Participant & { rank: 1 | 2 | 3; medal: "Vàng" | "Bạc" | "Đồng"; tie: string; points: string };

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

const participant = (db: MockData, r: Registration): Participant => {
  const a = personOf(db, r);
  const u = db.units.find((x) => x.id === a.unit_id)!;
  return { entryId: r.id, name: a.full_name, year: a.dob ? a.dob.slice(0, 4) : "—", unit: u.name, unitShort: u.short_name, unitId: u.id, color: u.color };
};

function findCategory(id: string) {
  const c = getMockDb().cats.find((x) => x.id === id);
  if (!c) throw new ApiError("Không tìm thấy nội dung.", 404);
  return c;
}

const confirmedEntries = (db: MockData, c: Category) => db.regs.filter((r) => r.category_id === c.id && r.is_lead !== false && r.status === "CONFIRMED" && !r.isDeleted);

function standings(db: MockData, c: Category): StandingRow[] | null {
  const med = medalsOf(db, c);
  if (!med) return null;
  const rows: StandingRow[] = [];
  const add = (list: Registration[], rank: 1 | 2 | 3, medal: StandingRow["medal"]) =>
    list.forEach((r) => {
      const t = med.rr?.find((x) => x.r === r);
      rows.push({
        ...participant(db, r),
        rank,
        medal,
        tie: list.length > 1 ? `Đồng hạng ${rank}` : "",
        points: t ? `${t.pts} điểm · ${t.w}T-${t.l}B · HS ${t.diff > 0 ? "+" : ""}${t.diff}` : "",
      });
    });
  add(med.gold, 1, "Vàng");
  add(med.silver, 2, "Bạc");
  add(med.bronze, 3, "Đồng");
  return rows;
}

// GET /categories/:id/bracket — null when no bracket exists yet.
export async function getBracket(categoryId: string): Promise<BracketDTO | null> {
  await latency(150);
  const db = getMockDb();
  const c = findCategory(categoryId);
  const b = db.brackets[c.id];
  if (!b) return null;
  const final = b.type === "KO" ? b.rounds[b.rounds.length - 1].matches[0] : null;
  const champ = final && final.status === "FINISHED" ? winnerOf(final) : null;
  return {
    categoryId: c.id,
    type: b.type,
    rounds: b.rounds.map((rd) => ({ label: rd.label, matches: rd.matches.map((m) => toMatchDTO(db, m)) })),
    participants: b.participants.map((r) => participant(db, r)),
    champion: champ ? { name: personOf(db, champ).full_name, unit: participant(db, champ).unit } : null,
    finalFighting: final?.status === "FIGHTING",
    standings: standings(db, c),
    table: medalsOf(db, c)?.rr?.map((t) => ({ entryId: t.r.id, pts: t.pts, w: t.w, l: t.l, diff: t.diff })) ?? null,
    sameClubPairs:
      b.type === "KO"
        ? b.rounds[0].matches
            .filter((m) => m.red && m.blue && personOf(db, m.red).unit_id === personOf(db, m.blue).unit_id)
            .map((m) => `${participant(db, m.red!).unitShort}: ${personOf(db, m.red!).full_name} – ${personOf(db, m.blue!).full_name}`)
        : [],
  };
}

export type BracketSetup = { participants: Participant[]; clubCount: number; violations: string[] };

/** Server-side thresholds for drawing a bracket. */
const MIN_CLUBS = 3;
const MAX_PER_CLUB = 3;

// GET /categories/:id/bracket/setup — approved entries and rule violations before drawing.
export async function getBracketSetup(categoryId: string): Promise<BracketSetup> {
  await latency(120);
  const db = getMockDb();
  const part = confirmedEntries(db, findCategory(categoryId)).map((r) => participant(db, r));
  const perClub = new Map<number, Participant[]>();
  part.forEach((p) => perClub.set(p.unitId, [...(perClub.get(p.unitId) ?? []), p]));
  const violations: string[] = [];
  if (perClub.size < MIN_CLUBS) violations.push(`Số đơn vị tối thiểu: ${MIN_CLUBS} — hiện có ${perClub.size} đơn vị.`);
  perClub.forEach((list) => list.length > MAX_PER_CLUB && violations.push(`${list[0].unit} có ${list.length} võ sĩ — vượt mức cho phép ${MAX_PER_CLUB}.`));
  return { participants: part, clubCount: perClub.size, violations };
}

// POST /categories/:id/bracket — draws a draft bracket from the approved entries.
export async function createBracket(categoryId: string, input: { type: BracketType; avoidSameClub: boolean }) {
  await latency();
  const db = getMockDb();
  const c = findCategory(categoryId);
  const part = confirmedEntries(db, c);
  if (part.length < 2) throw new ApiError("Cần ít nhất 2 VĐV đã duyệt để tạo sơ đồ.");
  c.bracket_type = input.type;
  makeBracket(db, c, part, input.avoidSameClub);
  c.bracket = "draft";
}

// POST /categories/:id/bracket/redraw — a published bracket goes back to draft.
export async function redrawBracket(categoryId: string) {
  await latency();
  const db = getMockDb();
  const c = findCategory(categoryId);
  makeBracket(db, c, db.brackets[c.id].participants, true);
  if (c.bracket === "published") c.bracket = "draft";
}

// POST /categories/:id/bracket/publish
export async function publishBracket(categoryId: string) {
  await latency();
  findCategory(categoryId).bracket = "published";
}

// PUT /categories/:id/bracket/slots — manual KO order (entry ids, null = bye).
export async function saveKnockoutSlots(categoryId: string, slots: (number | null)[]) {
  await latency(200);
  const db = getMockDb();
  const c = findCategory(categoryId);
  buildKO(db, c, slots.map((id) => (id ? db.regs.find((r) => r.id === id)! : null)));
}

// PUT /categories/:id/bracket/corners — swaps red/blue of the given round-robin matches.
export async function swapRoundRobinCorners(categoryId: string, matchIds: string[]) {
  await latency(200);
  const db = getMockDb();
  findCategory(categoryId);
  matchIds.forEach((id) => {
    const m = db.matches.find((x) => x.id === id);
    if (m) [m.red, m.blue] = [m.blue, m.red];
  });
}

export type MedalAdjustment = { entryId: number; eligible: boolean; points: string; override: "" | "NONE" | "WAIVED" };

// PUT /categories/:id/medals — BTC eligibility / points / overrides. (Prototype: accepted, not applied.)
export async function saveMedalAdjustments(categoryId: string, _rows: MedalAdjustment[]) {
  await latency();
  findCategory(categoryId);
}
