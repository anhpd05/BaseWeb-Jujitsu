import {
  ROLE_LABEL,
  SEAT_ROLES,
  type Roster,
  type AssignMatch,
  type AssignSlot,
  type Assignment,
  type FixedInput,
  type FixedResult,
  type SeatDrafts,
  type ProposalMode,
  type MissingReason,
  type Proposal,
  type OfficialResult,
} from "@/api/competition/assignments";
import { HttpError, route } from "../http";
import { getCompetitionDb } from "./store";
import { hhmm, minutes, personOf, sideOf, timeOf } from "./engine";
import { ensureReferees } from "./referee-seed";
import { pad2 } from "@/lib/format";
import type { FixedRole, Match, MatSlot, MockData, Seat, SeatRole } from "@/types/domain";
import { listEventReferees } from "./referees";

const emptySeat = (): Seat => ({
  rid: null,
  src: "manual",
  ok: false,
  drift: false,
});
const rosterOf = (s: MatSlot): Roster => s.roster ?? (s.roster = { members: [], approved: false, stale: [] });
function ensureMatch(m: Match) {
  m.fixed ??= { MAT: null, VAR: null };
  m.seats ??= {
    J1: emptySeat(),
    J2: emptySeat(),
    J3: emptySeat(),
    REF: emptySeat(),
  };
}

function db() {
  const d = getCompetitionDb();
  ensureReferees(d);
  return d;
}

const ageGroup = (d: MockData, m: Match) => {
  for (const [k, [a, b]] of Object.entries(d.PRE)) if (a === m.cat.age_min && b === m.cat.age_max) return k;
  return "";
};

function toMatch(d: MockData, m: Match): AssignMatch {
  ensureMatch(m);
  const c = m.cat;
  return {
    id: m.id,
    bout: m.bout_number,
    time: timeOf(d, m),
    roundLabel: m.roundLabel,
    categoryName: c.name,
    info: `${c.discipline.name_vi} · ${c.gender === "M" ? "Nam" : c.gender === "F" ? "Nữ" : "Hỗn hợp"} · ${c.kg ? `${c.kg} kg` : "không chia kg"} · ${ageGroup(d, m)}`,
    red: sideOf(d, m, "red"),
    blue: sideOf(d, m, "blue"),
    status: m.status,
    locked: m.status !== "SCHEDULED",
    athleteUnitIds: [m.red, m.blue].filter(Boolean).map((r) => personOf(d, r!).unit_id),
    fixed: { ...m.fixed! },
    seats: Object.fromEntries(SEAT_ROLES.map((k) => [k, { ...m.seats![k] }])) as Record<SeatRole, Seat>,
  };
}

// GET /events/:id/assignment?day=2
async function getAssignment(eventId: string, day: number): Promise<Assignment> {
  const referees = await listEventReferees(eventId);
  const d = db();
  const ev = d.events.find((e) => e.id === eventId);
  const all = d.slots.flatMap((s) => s.queue);
  all.forEach(ensureMatch);
  const seats = all.flatMap((m) => SEAT_ROLES.map((k) => m.seats![k]));
  return {
    blocked: !ev?.schedulePublishedAt ? "no-schedule" : !referees.length ? "no-referees" : null,
    publishedAt: ev?.schedulePublishedAt ?? null,
    days: d.days.map((x) => ({ day: x.day, date: x.date })),
    slots: d.slots
      .filter((s) => s.day === day)
      .map((s) => ({
        slotId: s.slotId,
        name: s.name,
        day: s.day,
        startTime: s.startTime,
        endTime: hhmm(minutes(s.startTime) + s.delayMinutes + s.queue.length * (s.matchMin + s.restMin)).slice(0, 5),
        roster: {
          ...rosterOf(s),
          members: [...rosterOf(s).members],
          stale: [...rosterOf(s).stale],
        },
        matches: s.queue.map((m) => toMatch(d, m)),
      })),
    totals: {
      seats: seats.length,
      filled: seats.filter((s) => s.rid).length,
      approved: seats.filter((s) => s.ok).length,
    },
    referees,
  };
}

const findSlot = (d: MockData, id: string) => {
  const s = d.slots.find((x) => x.slotId === id);
  if (!s) throw new HttpError("Không tìm thấy sàn.", 404);
  return s;
};
const rosterReady = (s: MatSlot) => rosterOf(s).approved && !rosterOf(s).stale.length;

// PUT /slots/:id/roster — saves and approves the referee list of a mat.
async function saveRoster(slotId: string, members: string[]) {
  Object.assign(rosterOf(findSlot(db(), slotId)), {
    members: [...members],
    approved: true,
    stale: [],
  });
}

// POST /slots/:id/fixed — sets/clears a fixed role over the whole mat or a range of its matches.
async function applyFixed(eventId: string, slotId: string, p: FixedInput): Promise<FixedResult> {
  const d = db();
  const s = findSlot(d, slotId);
  if (!rosterReady(s)) throw new HttpError("Cần lưu và duyệt roster sàn trước khi chỉ định cố định.");
  const refs = d.eventRefs!.filter((r) => r.event_id === eventId);
  const ref = refs.find((r) => r.id === p.who);
  const range = p.whole ? s.queue : s.queue.slice(Math.min(p.from, p.to), Math.max(p.from, p.to) + 1);
  const res: FixedResult = { changed: [], skipped: [], same: [], warns: [] };
  range.forEach((m) => {
    ensureMatch(m);
    const b = `#${m.bout_number}`;
    if (m.status !== "SCHEDULED") return res.skipped.push(`${b} (đã/đang chấm)`);
    if (p.clear) {
      if (m.fixed![p.role]) {
        m.fixed![p.role] = null;
        res.changed.push(b);
      } else res.same.push(b);
      return;
    }
    if (SEAT_ROLES.some((k) => m.seats![k].rid === p.who) || (Object.keys(m.fixed!) as FixedRole[]).some((k) => k !== p.role && m.fixed![k] === p.who))
      return res.skipped.push(`${b} (người này đã giữ vai khác trong trận)`);
    if (m.fixed![p.role] === p.who) return res.same.push(b);
    m.fixed![p.role] = p.who;
    res.changed.push(b);
    const unitIds = [m.red, m.blue].filter(Boolean).map((r) => personOf(d, r!).unit_id);
    if (ref && !ref.is_neutral && unitIds.includes(ref.referee_snapshot.unit_id)) res.warns.push(`${b}: Cùng đơn vị VĐV`);
  });
  return res;
}

// PUT /matches/seats — hand edits; edited seats go back to "not officially approved".
async function saveSeats(drafts: SeatDrafts) {
  const d = db();
  const bad: string[] = [];
  Object.entries(drafts).forEach(([mid, patch]) => {
    const m = d.matches.find((x) => x.id === mid)!;
    ensureMatch(m);
    const holders: Record<string, number> = {};
    SEAT_ROLES.forEach((k) => {
      const rid = k in patch ? patch[k] : m.seats![k].rid;
      if (rid) holders[rid] = (holders[rid] ?? 0) + 1;
    });
    Object.values(m.fixed!).forEach((v) => v && (holders[v] = (holders[v] ?? 0) + 1));
    if (Object.values(holders).some((n) => n > 1)) bad.push(`#${m.bout_number}`);
  });
  if (bad.length) throw new HttpError(`Không lưu được: một người giữ hai vai trong trận ${bad.join(", ")}. Sửa lại trước khi lưu.`);
  Object.entries(drafts).forEach(([mid, patch]) => {
    const m = d.matches.find((x) => x.id === mid)!;
    (Object.keys(patch) as SeatRole[]).forEach(
      (k) =>
        (m.seats![k] = {
          rid: patch[k] ?? null,
          src: "manual",
          ok: false,
          drift: false,
        }),
    );
  });
  return Object.keys(drafts).length;
}

/**
 * POST /assignment/proposals — computes seat proposals for the chosen mats (an async job on the real backend).
 * Rules: different club unless neutral, one role per person per match, balance load, skip started matches.
 */
async function computeProposal(eventId: string, day: number, slotIds: string[], mode: ProposalMode): Promise<Proposal> {
  const d = db();
  const refs = new Map(d.eventRefs!.filter((r) => r.event_id === eventId).map((r) => [r.id, r]));
  const p: Proposal = {
    day,
    slots: slotIds,
    mode,
    assign: {},
    missing: [],
    warnings: [],
    skipped: [],
    matched: 0,
    total: 0,
    newSeats: 0,
    keptSeats: 0,
    minute: pad2(40 + Math.floor(Math.random() * 19)),
  };
  d.slots
    .filter((s) => slotIds.includes(s.slotId))
    .forEach((s) => {
      const roster = rosterOf(s).members;
      const load: Record<string, number> = Object.fromEntries(roster.map((id) => [id, 0]));
      s.queue.forEach((m, mi) => {
        ensureMatch(m);
        p.total++;
        if (m.status !== "SCHEDULED") return p.skipped.push(`#${m.bout_number}`);
        p.matched++;
        const a: Proposal["assign"][string] = (p.assign[m.id] = {});
        const used = new Set(Object.values(m.fixed!).filter(Boolean) as string[]);
        const unitIds = [m.red, m.blue].filter(Boolean).map((r) => personOf(d, r!).unit_id);
        const warn = (id: string) => {
          const r = refs.get(id);
          return !!r && !r.is_neutral && unitIds.includes(r.referee_snapshot.unit_id);
        };
        SEAT_ROLES.forEach((k) => {
          const cur = m.seats![k];
          if (cur.rid && (mode === "fill_empty" || (mode === "keep_manual" && cur.src === "manual"))) {
            a[k] = { rid: cur.rid, kind: "kept" };
            used.add(cur.rid);
            p.keptSeats++;
          }
        });
        SEAT_ROLES.forEach((k) => {
          if (a[k]) return;
          const miss = (reason: MissingReason) => {
            p.missing.push({
              matchId: m.id,
              bout: `#${m.bout_number}`,
              role: k,
              reason,
            });
            a[k] = { rid: null, kind: "new" };
          };
          if (s.slotId === "S2-2" && mi === 1 && k === "J3") return miss("SEARCH_LIMIT");
          if (!roster.length) return miss("NO_CANDIDATES");
          const cand = roster.filter((id) => !used.has(id) && !warn(id)).sort((x, y) => load[x] - load[y]);
          if (!cand.length) return miss("INSUFFICIENT_REFEREES");
          load[cand[0]]++;
          used.add(cand[0]);
          a[k] = { rid: cand[0], kind: "new" };
          p.newSeats++;
        });
      });
      const top = Object.keys(load).sort((x, y) => load[y] - load[x])[0];
      if (top && load[top] > 6) p.warnings.push(`${refs.get(top)?.referee_snapshot.full_name} làm ${load[top]} ghế ở ${s.name} — cân bằng tải ở mức tốt nhất có thể.`);
    });
  p.warnings.push("Ghế TT đài được đồng bộ (mirror) sang màn chấm khi duyệt chính thức.");
  return p;
}

// POST /assignment/proposals/approve — writes the proposal (with BTC overrides) into the saved draft.
async function approveProposal(p: Proposal, overrides: Record<string, string | null>) {
  const d = db();
  Object.entries(p.assign).forEach(([mid, seats]) => {
    const m = d.matches.find((x) => x.id === mid)!;
    (Object.keys(seats) as SeatRole[]).forEach((k) => {
      const key = mid + k;
      const rid = key in overrides ? overrides[key] : seats[k]!.rid;
      m.seats![k] = {
        rid,
        src: seats[k]!.kind === "kept" ? m.seats![k].src : "auto",
        ok: false,
        drift: false,
      };
    });
  });
}

// POST /assignment/official — approves every seat of SCHEDULED matches on the chosen mats.
async function approveOfficial(slotIds: string[]): Promise<OfficialResult> {
  const d = db();
  const r = { slots: 0, approved: 0, matches: 0, skipped: 0 };
  const empty: string[] = [];
  const drift: string[] = [];
  d.slots
    .filter((s) => slotIds.includes(s.slotId))
    .forEach((s) => {
      r.slots++;
      s.queue.forEach((m) => {
        ensureMatch(m);
        if (m.status !== "SCHEDULED") return r.skipped++;
        r.matches++;
        SEAT_ROLES.forEach((k) => {
          const seat = m.seats![k];
          if (!seat.ok) {
            seat.ok = true;
            r.approved++;
          }
          if (!seat.rid) empty.push(`#${m.bout_number} ${ROLE_LABEL[k]}`);
          if (seat.drift) drift.push(`#${m.bout_number}`);
        });
      });
    });
  return {
    ...r,
    empty: empty.join(", ") || "Không có",
    drift: drift.join(", ") || "Không có",
  };
}

export const assignmentRoutes = [
  route("GET /events/:id/assignment", ({ params, query }) => getAssignment(params.id, +(query.get("day") ?? 1))),
  route("PUT /slots/:id/roster", ({ params, body }) => saveRoster(params.id, body.members)),
  route("POST /slots/:id/fixed", ({ params, body }) => applyFixed(body.eventId, params.id, body)),
  route("PUT /matches/seats", ({ body }) => saveSeats(body.drafts)),
  route("POST /assignment/proposals", ({ body }) => computeProposal(body.eventId, body.day, body.slotIds, body.mode)),
  route("POST /assignment/proposals/approve", ({ body }) => approveProposal(body.proposal, body.overrides)),
  route("POST /assignment/official", ({ body }) => approveOfficial(body.slotIds)),
];
