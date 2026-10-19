import { getMockDb, latency } from "@/lib/mock-db";
import { ageGroupOf, medalsOf, personOf } from "@/mocks/engine";
import type { Gender, MockData, Registration } from "@/types/domain";

// Spectator-facing data: no login, scoped by the ?eventId the link carries.

export type PublicEvent = { id: string; name: string; locationName: string; startTime: string; schedulePublishedAt: string | null };

// GET /public/events/:id — null when the id is unknown.
export async function getPublicEvent(eventId: string): Promise<PublicEvent | null> {
  await latency(100);
  const e = getMockDb().events.find((x) => x.id === eventId && !x.hiddenFromPublic);
  return e ? { id: e.id, name: e.name, locationName: e.location_name, startTime: e.start_time, schedulePublishedAt: e.schedulePublishedAt } : null;
}

export type PublicMedalist = { name: string; unit: string; year: string };
export type PublicCategoryResult = {
  categoryId: string;
  name: string;
  kg: number | null;
  hasResult: boolean;
  /** Team categories: medals cannot be computed yet. */
  unsupported: boolean;
  gold: PublicMedalist[];
  silver: PublicMedalist[];
  bronze: PublicMedalist[];
};
export type PublicResults = {
  groups: { title: string; categories: PublicCategoryResult[] }[];
  medalCount: number;
  finished: number;
  categoryCount: number;
  tally: { rank: number; name: string; shortName: string; color: string; gold: number; silver: number; bronze: number; total: number }[];
  /** One line per finished category, for the "new result" ticker. */
  headlines: string[];
};

const genderWord = (g: Gender | null) => (g === "M" ? "Nam" : g === "F" ? "Nữ" : "Hỗn hợp");

function medalist(db: MockData, r: Registration): PublicMedalist {
  const a = personOf(db, r);
  return { name: a.full_name, unit: db.units.find((u) => u.id === a.unit_id)!.short_name, year: a.dob ? a.dob.slice(0, 4) : "" };
}

// GET /public/events/:id/results — every category (with or without medals) grouped by discipline · gender · age.
export async function getPublicResults(eventId: string): Promise<PublicResults> {
  await latency(150);
  const db = getMockDb();
  const cats = db.cats.filter((c) => c.event_id === eventId && !c.hidden);
  const groups = new Map<string, PublicCategoryResult[]>();
  const tally = new Map<number, { g: number; s: number; b: number }>();
  const headlines: string[] = [];
  let medalCount = 0;
  let finished = 0;
  cats.forEach((c) => {
    const m = medalsOf(db, c);
    const key = `${c.discipline.name_vi} · ${genderWord(c.gender)} · ${ageGroupOf(db, c)}`;
    const list = groups.get(key) ?? [];
    list.push({
      categoryId: c.id,
      name: c.name,
      kg: c.kg,
      hasResult: !!m,
      unsupported: c.type === "TEAM",
      gold: m ? m.gold.map((r) => medalist(db, r)) : [],
      silver: m ? m.silver.map((r) => medalist(db, r)) : [],
      bronze: m ? m.bronze.map((r) => medalist(db, r)) : [],
    });
    groups.set(key, list);
    if (!m) return;
    finished++;
    medalCount += m.gold.length + m.silver.length + m.bronze.length;
    const g = medalist(db, m.gold[0]);
    headlines.push(`HCV ${c.name}: ${g.name} (${g.unit})`);
    const add = (rs: Registration[], k: "g" | "s" | "b") =>
      rs.forEach((r) => {
        const uid = personOf(db, r).unit_id;
        const t = tally.get(uid) ?? { g: 0, s: 0, b: 0 };
        t[k]++;
        tally.set(uid, t);
      });
    add(m.gold, "g");
    add(m.silver, "s");
    add(m.bronze, "b");
  });
  return {
    groups: [...groups].map(([title, categories]) => ({ title, categories })),
    medalCount,
    finished,
    categoryCount: cats.length,
    tally: [...tally]
      .map(([id, t]) => ({ u: db.units.find((x) => x.id === id)!, ...t }))
      .sort((a, b) => b.g - a.g || b.s - a.s || b.b - a.b)
      .map((x, i) => ({ rank: i + 1, name: x.u.name, shortName: x.u.short_name, color: x.u.color, gold: x.g, silver: x.s, bronze: x.b, total: x.g + x.s + x.b })),
    headlines,
  };
}
