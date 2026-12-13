import { route } from "../http";
import type { Medalist, Podium, MedalTallyRow, Results } from "@/api/competition/results";
import { getCompetitionDb } from "./store";
import { ageGroupOf, medalsOf, personOf } from "./engine";
import type { Gender, MockData, Registration } from "@/types/domain";

const medalist = (db: MockData, r: Registration): Medalist => {
  const a = personOf(db, r);
  const u = db.units.find((x) => x.id === a.unit_id)!;
  return {
    registrationId: Number(r.id),
    name: a.full_name,
    unit: u.name,
    unitId: u.id,
    year: a.dob ? a.dob.slice(0, 4) : "",
  };
};

// GET /events/:id/results — podiums of finished categories and the medal table by club.
async function getResults(eventId: string): Promise<Results> {
  const db = getCompetitionDb();
  const cats = db.cats.filter((c) => c.event_id === eventId && !c.hidden);
  const podiums: Podium[] = [];
  const tally = new Map(
    db.units.map((u) => [
      u.id,
      {
        unitId: u.id,
        name: u.name,
        shortName: u.short_name,
        color: u.color,
        gold: 0,
        silver: 0,
        bronze: 0,
        total: 0,
      },
    ]),
  );
  cats.forEach((c) => {
    const m = medalsOf(db, c);
    if (!m) return;
    podiums.push({
      categoryId: c.id,
      name: c.name,
      disciplineId: c.discipline_id,
      disciplineName: c.discipline.name_vi,
      gender: c.gender,
      ageGroup: ageGroupOf(db, c),
      roundRobin: !!m.rr,
      gold: medalist(db, m.gold[0]),
      silver: medalist(db, m.silver[0]),
      bronze: m.bronze.map((r) => medalist(db, r)),
    });
    const unitOf = (r: Registration) => tally.get(personOf(db, r).unit_id)!;
    m.gold.forEach((r) => unitOf(r).gold++);
    m.silver.forEach((r) => unitOf(r).silver++);
    m.bronze.forEach((r) => unitOf(r).bronze++);
  });
  return {
    categoryCount: cats.length,
    podiums,
    tally: [...tally.values()]
      .map((t) => ({ ...t, total: t.gold + t.silver + t.bronze }))
      .filter((t) => t.total > 0)
      .sort((a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze),
    unsupported: cats
      .filter((c) => c.type === "TEAM")
      .map((c) => ({
        name: c.name,
        why: "Nội dung đội (Duo) — API chưa hỗ trợ tính huy chương cho dạng đội, hiển thị lý do thay vì ẩn nội dung.",
      })),
    walkovers: cats
      .map((c) => ({
        categoryId: c.id,
        category: c.name,
        count: db.matches.filter((m) => m.catId === c.id && m.result_type === "WALKOVER").length,
      }))
      .filter((w) => w.count > 0),
  };
}

export const resultRoutes = [route("GET /events/:id/results", ({ params }) => getResults(params.id))];
