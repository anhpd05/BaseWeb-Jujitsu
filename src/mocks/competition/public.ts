import { route } from "../http";
import type { PublicEvent, PublicMedalist, PublicCategoryResult, PublicResults } from "@/api/competition/public";
import { getCompetitionDb } from "./store";
import { getBracket } from "./brackets";
import { listCategories } from "./categories";
import { ageGroupOf, medalsOf, personOf } from "./engine";
import { listEvents } from "./events";
import { listMatches } from "./matches";
import { getSchedule } from "./schedule";
import type { Gender, MockData, Registration } from "@/types/domain";

// Spectator-facing data: no login, scoped by the ?eventId the link carries.

// GET /public/events/:id — null when the id is unknown.
async function getPublicEvent(eventId: string): Promise<PublicEvent | null> {
  const e = getCompetitionDb().events.find((x) => x.id === eventId && !x.hiddenFromPublic);
  return e
    ? {
        id: e.id,
        name: e.name,
        locationName: e.location_name,
        startTime: e.start_time,
        schedulePublishedAt: e.schedulePublishedAt,
      }
    : null;
}

const genderWord = (g: Gender | null) => (g === "M" ? "Nam" : g === "F" ? "Nữ" : "Hỗn hợp");

function medalist(db: MockData, r: Registration): PublicMedalist {
  const a = personOf(db, r);
  return {
    name: a.full_name,
    unit: db.units.find((u) => u.id === a.unit_id)!.short_name,
    year: a.dob ? a.dob.slice(0, 4) : "",
  };
}

// GET /public/events/:id/results — every category (with or without medals) grouped by discipline · gender · age.
async function getPublicResults(eventId: string): Promise<PublicResults> {
  const db = getCompetitionDb();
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
      .map((x, i) => ({
        rank: i + 1,
        name: x.u.name,
        shortName: x.u.short_name,
        color: x.u.color,
        gold: x.g,
        silver: x.s,
        bronze: x.b,
        total: x.g + x.s + x.b,
      })),
    headlines,
  };
}

const pub = { public: true };
const visible = (id: string) => getCompetitionDb().events.some((e) => e.id === id && !e.hiddenFromPublic);

export const publicRoutes = [
  route("GET /public/events", async () => (await listEvents()).filter((e) => !e.hiddenFromPublic), pub),
  route("GET /public/events/:id", ({ params }) => getPublicEvent(params.id), pub),
  route(
    "GET /public/events/:id/schedule",
    async ({ params }) => {
      const s = await getSchedule(params.id);
      return visible(params.id) && s.publishedAt ? s : { ...s, slots: [], publishedAt: null };
    },
    pub,
  ),
  route("GET /public/events/:id/matches", async ({ params }) => (visible(params.id) ? listMatches(params.id, { publishedOnly: true }) : []), pub),
  route("GET /public/events/:id/categories", async ({ params }) => (visible(params.id) ? listCategories(params.id) : []), pub),
  route(
    "GET /public/categories/:id/bracket",
    async ({ params }) => {
      const c = getCompetitionDb().cats.find((x) => x.id === params.id);
      return c && c.bracket === "published" && visible(c.event_id) ? getBracket(params.id) : null;
    },
    pub,
  ),
  route("GET /public/events/:id/results", ({ params }) => getPublicResults(params.id), pub),
];
