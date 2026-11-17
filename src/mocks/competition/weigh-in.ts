import { route } from "../http";
import { commitOutcomes, type WeighCorner, type WeighDayStats, type WeighDaySummary, type WeighEntry } from "@/api/competition/weigh-in";
import { ageGroupOf, personOf, winnerOf } from "./engine";
import { getWeighStore, weighKey } from "./weigh";
import { getCompetitionDb } from "./store";
import type { Gender, Match, MockData } from "@/types/domain";

/** Corners of a day's published matches, in bout order. */
function cornersOf(db: MockData, day: number): { m: Match; c: "red" | "blue" }[] {
  return db.matches
    .filter((m) => m.day === day && m.cat.bracket === "published")
    .sort((a, b) => (a.bout_number ?? 999) - (b.bout_number ?? 999))
    .flatMap((m) => (["red", "blue"] as const).map((c) => ({ m, c })));
}

const entryOf = (db: MockData, day: number, regId: number): WeighEntry =>
  getWeighStore(db).entries[weighKey(day, regId)] ?? {
    time: "",
    kg: "",
    status: null,
    committed: false,
  };

/** A registration with several corners in a day is weighed once: stats count each registration once. */
function statsOf(db: MockData, day: number): WeighDayStats {
  const cs = cornersOf(db, day);
  const known = cs.filter(({ m, c }) => m[c]);
  const seen = new Set<number>();
  const s = { weighed: 0, passed: 0, failed: 0, entered: 0 };
  known.forEach(({ m, c }) => {
    const id = m[c]!.id;
    if (seen.has(id)) return;
    seen.add(id);
    const e = entryOf(db, day, id);
    if (e.kg || e.time) s.entered++;
    if (e.status) s.weighed++;
    if (e.status === "PASS") s.passed++;
    if (e.status === "FAIL") s.failed++;
  });
  return {
    total: seen.size,
    corners: cs.length,
    tbd: cs.length - known.length,
    ...s,
    pending: seen.size - s.weighed,
  };
}

// GET /events/:id/weigh-in/days — null when the schedule has not been published (weigh lists come from it).
async function listWeighDays(eventId: string): Promise<WeighDaySummary[] | null> {
  const db = getCompetitionDb();
  if (!db.events.find((e) => e.id === eventId)?.schedulePublishedAt) return null;
  const store = getWeighStore(db);
  return db.days.map((d) => {
    const mats = db.slots.filter((s) => s.day === d.day);
    return {
      day: d.day,
      date: d.date,
      committed: !!store.days[d.day]?.committed,
      savedAt: store.days[d.day]?.savedAt ?? "",
      mats: mats.length,
      matches: mats.reduce((n, s) => n + s.queue.length, 0),
      stats: statsOf(db, d.day),
    };
  });
}

// GET /events/:id/weigh-in/days/:day
async function getWeighDay(day: number): Promise<{ summary: WeighDaySummary; corners: WeighCorner[] }> {
  const db = getCompetitionDb();
  const store = getWeighStore(db);
  const d = db.days.find((x) => x.day === day)!;
  const corners = cornersOf(db, day).map(({ m, c }): WeighCorner => {
    const base = {
      matchId: m.id,
      bout: m.bout_number,
      roundLabel: m.roundLabel,
      corner: c,
      categoryId: m.catId,
      categoryName: m.cat.name,
      ageGroup: ageGroupOf(db, m.cat),
      limitKg: m.cat.kg,
      matchFinished: m.status === "FINISHED",
    };
    const r = m[c];
    if (!r) {
      const feed = c === "red" ? m.redFeed : m.blueFeed;
      return {
        ...base,
        tbd: true,
        placeholder: feed ? (feed.bye ? "Đặc cách" : `Chờ thắng trận #${feed.bout_number ?? "?"}`) : "Chưa xác định",
      };
    }
    const a = personOf(db, r);
    const u = db.units.find((x) => x.id === a.unit_id)!;
    return {
      ...base,
      tbd: false,
      entryId: r.id,
      name: a.full_name,
      unit: u.name,
      unitShort: u.short_name,
      gender: a.gender,
      entry: entryOf(db, day, r.id),
    };
  });
  const mats = db.slots.filter((s) => s.day === day);
  return {
    summary: {
      day,
      date: d.date,
      committed: !!store.days[day]?.committed,
      savedAt: store.days[day]?.savedAt ?? "",
      mats: mats.length,
      matches: corners.length / 2,
      stats: statsOf(db, day),
    },
    corners,
  };
}

// PATCH /weigh-in/days/:day/entries — autosave of edited rows.
async function saveWeighEntries(day: number, changes: Record<number, Partial<WeighEntry>>) {
  const db = getCompetitionDb();
  const store = getWeighStore(db);
  Object.entries(changes).forEach(([regId, patch]) => {
    const k = weighKey(day, +regId);
    store.entries[k] = { ...entryOf(db, day, +regId), ...patch };
  });
  const t = new Date();
  store.days[day].savedAt = [t.getHours(), t.getMinutes(), t.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
}

// POST /weigh-in/days/:day/commit — locks weighed corners, writes walkovers into matches and brackets.
// Returns how many matches are still held (the day is only fully committed when none are).
async function commitWeighDay(day: number): Promise<number> {
  const db = getCompetitionDb();
  const store = getWeighStore(db);
  const { corners } = await getWeighDay(day);
  const outcomes = commitOutcomes(corners);
  outcomes.forEach((o) => {
    if (o.kind === "HELD") return;
    const m = db.matches.find((x) => x.id === o.matchId)!;
    (["red", "blue"] as const).forEach((c) => {
      const r = m[c];
      if (r)
        store.entries[weighKey(day, r.id)] = {
          ...entryOf(db, day, r.id),
          committed: true,
        };
    });
    if (o.kind === "WALKOVER") {
      Object.assign(m, {
        status: "FINISHED",
        win_corner: o.text.startsWith("Xanh") ? "BLUE" : "RED",
        result_type: "WALKOVER",
        win_method_desc: "Thắng do đối thủ rớt cân",
        finish_round: null,
        finish_time: null,
      });
      const next = db.matches.find((z) => z.redFeed === m || z.blueFeed === m);
      if (next) next[next.redFeed === m ? "red" : "blue"] = winnerOf(m);
    }
    if (o.kind === "NO_WINNER")
      Object.assign(m, {
        status: "FINISHED",
        win_corner: null,
        result_type: "NC",
        win_method_desc: "Hai góc rớt cân",
      });
  });
  const held = outcomes.filter((o) => o.kind === "HELD").length;
  if (!held) store.days[day].committed = true;
  return held;
}

export const weighRoutes = [
  route("GET /events/:id/weigh-in/days", ({ params }) => listWeighDays(params.id)),
  route("GET /weigh-in/days/:day", ({ params }) => getWeighDay(+params.day)),
  route("PATCH /weigh-in/days/:day/entries", ({ params, body }) => saveWeighEntries(+params.day, body)),
  route("POST /weigh-in/days/:day/commit", ({ params }) => commitWeighDay(+params.day)),
];
