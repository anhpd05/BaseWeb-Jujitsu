import { route } from "../http";
import type { BoardSlot, Board, ScheduleState, PublishResult } from "@/api/competition/schedule";
import { NOW } from "@/lib/clock";
import { pad2 } from "@/lib/format";
import { getCompetitionDb } from "./store";

// GET /events/:id/schedule — the mat board as last saved.
export async function getSchedule(eventId: string): Promise<ScheduleState> {
  const db = getCompetitionDb();
  return {
    days: db.days.map((d) => ({ day: d.day, date: d.date })),
    slots: db.slots.map((s) => ({
      slotId: s.slotId,
      name: s.name,
      day: s.day,
      startTime: s.startTime,
      matchMin: s.matchMin,
      restMin: s.restMin,
      delayMinutes: s.delayMinutes,
      maxMatches: s.maxMatches,
      queue: s.queue.map((m) => m.id),
    })),
    publishedAt: db.events.find((e) => e.id === eventId)?.schedulePublishedAt ?? null,
  };
}

/** Writes a board: mats, their settings and queues; matches not on any mat lose their day/mat. */
function applyBoard(board: Board) {
  const db = getCompetitionDb();
  const byId = new Map(db.matches.map((m) => [m.id, m]));
  const old = new Map(db.slots.map((s) => [s.slotId, s]));
  db.days = board.days.map((d) => ({ ...d }));
  db.slots = board.slots.map((b) => {
    const s = old.get(b.slotId) ?? {
      playedMatchIds: [],
      currentMatchId: null,
      queue: [],
    };
    return {
      ...s,
      ...b,
      queue: b.queue.map((id) => byId.get(id)!).filter(Boolean),
    } as (typeof db.slots)[number];
  });
  const placed = new Set<string>();
  db.slots.forEach((s) =>
    s.queue.forEach((m) => {
      m.slotId = s.slotId;
      m.day = s.day;
      placed.add(m.id);
    }),
  );
  db.matches.forEach((m) => {
    if (!placed.has(m.id)) {
      m.slotId = undefined;
      m.day = undefined;
    }
  });
}

// PUT /events/:id/schedule — saves the draft board (spectators don't see it until published).
async function saveSchedule(_eventId: string, board: Board) {
  applyBoard(board);
}

let publishedOnce = false;

/**
 * POST /events/:id/schedule/publish — saves the board, renumbers bouts in mat order
 * (day by day, round-robin across mats) and publishes the spectator schedule.
 * The first full-event publish simulates a failed public snapshot sync, like the design.
 */
async function publishSchedule(eventId: string, board: Board, scope: "day" | "all", day: number): Promise<PublishResult> {
  applyBoard(board);
  const db = getCompetitionDb();
  const placed = new Set(db.slots.flatMap((s) => s.queue.map((m) => m.id)));
  let bout = 1;
  const days = scope === "all" ? db.days.map((d) => d.day) : [day];
  if (scope !== "all") bout = db.slots.filter((s) => s.day < day).reduce((n, s) => n + s.queue.length, 0) + 1;
  let written = 0;
  let renumbered = 0;
  days.forEach((dn) => {
    const mats = db.slots.filter((s) => s.day === dn);
    const depth = Math.max(0, ...mats.map((s) => s.queue.length));
    for (let i = 0; i < depth; i++)
      mats.forEach((s) => {
        const m = s.queue[i];
        if (!m) return;
        if (m.bout_number !== bout) renumbered++;
        m.bout_number = bout++;
        written++;
      });
  });
  db.matches
    .filter((m) => m.event_id === eventId && !placed.has(m.id) && m.bout_number)
    .forEach((m) => {
      m.bout_number = null;
      renumbered++;
    });
  const ok = !(scope === "all" && !publishedOnce);
  publishedOnce = true;
  const ev = db.events.find((e) => e.id === eventId);
  if (ev) ev.schedulePublishedAt = `${NOW.slice(0, 14)}${pad2(31 + Math.floor(Math.random() * 20))}`;
  return { ok, written, renumbered };
}

export const scheduleRoutes = [
  route("GET /events/:id/schedule", ({ params }) => getSchedule(params.id)),
  route("PUT /events/:id/schedule", ({ params, body }) => saveSchedule(params.id, body)),
  route("POST /events/:id/schedule/publish", ({ params, body }) => publishSchedule(params.id, body.board, body.scope, body.day)),
];
