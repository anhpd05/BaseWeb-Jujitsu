// Competition rules of the mock backend: brackets, winners, medals, mat timing.
// Ported from the design prototype. Used only by feature `api.ts` files (never by UI code).
import type { Notice, ResultInput, Side } from "@/api/competition/matches";
import type { Athlete, Category, Match, MatSlot, MockData, Registration } from "@/types/domain";
import { pad2 } from "@/lib/format";

export const winnerOf = (m: Match): Registration | null => (m.win_corner === "RED" ? m.red : m.win_corner === "BLUE" ? m.blue : null);
export const loserOf = (m: Match): Registration | null => (m.win_corner === "RED" ? m.blue : m.win_corner === "BLUE" ? m.red : null);

/** The athlete as registered for this entry (event snapshot over the club record). */
export function personOf(db: MockData, r: Registration): Athlete {
  const a = db.athletes.find((x) => x.id === r.tttc_athlete_id)!;
  return { ...a, ...(r.snapshot ?? {}) } as Athlete;
}

export const unitOfReg = (db: MockData, r: Registration) => db.units.find((u) => u.id === personOf(db, r).unit_id)!;

export const minutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/** 570 -> "09:30"; past midnight adds " (+1 ngày)". */
export const hhmm = (min: number) => {
  const d = Math.floor(min / 1440);
  const m = min % 1440;
  return `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}${d ? ` (+${d} ngày)` : ""}`;
};

export const slotOf = (db: MockData, m: Match): MatSlot | undefined => db.slots.find((s) => s.slotId === m.slotId);

export const slotStart = (s: MatSlot) => minutes(s.startTime) + s.delayMinutes;
export const slotPace = (s: MatSlot) => s.matchMin + s.restMin;

/** Planned start time of a match from its mat's queue position, or null if not on a mat. */
export function timeOf(db: MockData, m: Match): string | null {
  const s = slotOf(db, m);
  if (!s) return null;
  const i = s.queue.indexOf(m);
  if (i < 0) return null;
  return hhmm(slotStart(s) + i * slotPace(s));
}

export const dateOfDay = (db: MockData, day: number | null | undefined) => db.days.find((d) => d.day === day)?.date ?? null;

export function sideOf(db: MockData, m: Match, k: "red" | "blue"): Side {
  const r = m[k];
  const feed = k === "red" ? m.redFeed : m.blueFeed;
  if (r) {
    const a = personOf(db, r);
    const u = db.units.find((x) => x.id === a.unit_id)!;
    const win = !!m.win_corner && m.win_corner === k.toUpperCase();
    const lose = !!m.win_corner && !win && m.status === "FINISHED";
    return {
      name: a.full_name,
      unit: u.name,
      unitShort: u.short_name,
      unitId: u.id,
      year: a.dob ? a.dob.slice(0, 4) : "—",
      known: true,
      state: win ? "win" : lose ? "lose" : "",
    };
  }
  const tbd = {
    unitShort: "",
    unitId: null,
    year: "",
    known: false,
    state: "tbd" as const,
  };
  if (m.bye && k === "blue") return { ...tbd, name: "Miễn đấu (BYE)", unit: "Đặc cách vào vòng sau" };
  if (feed)
    return {
      ...tbd,
      name: feed.bye ? "Đặc cách" : `Thắng trận ${feed.bout_number ? `#${feed.bout_number}` : "(chưa có số)"}`,
      unit: "Chờ kết quả",
    };
  return { ...tbd, name: "Chưa xác định", unit: "" };
}

const RESULT_TEXT: Record<string, string> = {
  KO: "KO",
  TKO: "TKO",
  SUBMISSION: "Khuất phục (Submission)",
  DECISION: "Thắng điểm (Decision)",
  DRAW: "Hòa",
  NC: "Không kết quả (NC)",
  WALKOVER: "Bỏ cuộc / xử thắng (W.O)",
};

export function resultText(m: Match) {
  if (m.status !== "FINISHED") return m.status === "FIGHTING" ? "Đang diễn ra" : "—";
  return RESULT_TEXT[m.result_type ?? ""] ?? "Chưa xác định phương thức";
}

export function winText(m: Match) {
  if (m.status !== "FINISHED") return "";
  return m.win_corner === "RED" ? "Đỏ thắng" : m.win_corner === "BLUE" ? "Xanh thắng" : (m.win_corner as string) === "DRAW" ? "Hòa" : "Chưa có góc thắng";
}

export type RrRow = {
  r: Registration;
  w: number;
  l: number;
  pts: number;
  diff: number;
};

/** Round-robin table: 3 points per win, then score difference. */
export function rrTable(db: MockData, c: Category): RrRow[] {
  const b = db.brackets[c.id];
  const rows: RrRow[] = b.participants.map((r) => ({
    r,
    w: 0,
    l: 0,
    pts: 0,
    diff: 0,
  }));
  b.rounds.forEach((rd) =>
    rd.matches.forEach((m) => {
      if (m.status !== "FINISHED") return;
      const R = rows.find((x) => x.r === m.red)!;
      const B = rows.find((x) => x.r === m.blue)!;
      if (m.win_corner === "RED") {
        R.w++;
        B.l++;
        R.pts += 3;
      } else {
        B.w++;
        R.l++;
        B.pts += 3;
      }
      R.diff += m.sr - m.sb;
      B.diff += m.sb - m.sr;
    }),
  );
  return rows.sort((a, b2) => b2.pts - a.pts || b2.diff - a.diff);
}

export type Medals = {
  gold: Registration[];
  silver: Registration[];
  bronze: Registration[];
  rr: RrRow[] | null;
};

/** Medals of a finished category (KO: both semi-final losers get bronze). */
export function medalsOf(db: MockData, c: Category): Medals | null {
  const b = db.brackets[c.id];
  if (!b || c.progress !== "finished") return null;
  if (b.type === "KO") {
    const R = b.rounds.length;
    const f = b.rounds[R - 1].matches[0];
    const sf = R > 1 ? b.rounds[R - 2].matches : [];
    return {
      gold: [winnerOf(f)!],
      silver: [loserOf(f)!],
      bronze: sf.map(loserOf).filter((x): x is Registration => !!x),
      rr: null,
    };
  }
  const t = rrTable(db, c);
  return {
    gold: [t[0].r],
    silver: [t[1].r],
    bronze: t[2] ? [t[2].r] : [],
    rr: t,
  };
}

const hex = () => Math.random().toString(16).slice(2, 8);

const blankMatch = (c: Category) => ({
  cat: c,
  catId: c.id,
  event_id: c.event_id,
  status: "SCHEDULED" as const,
  win_corner: null,
  result_type: null,
  win_method_desc: null,
  finish_round: null,
  finish_time: null,
  sr: 0,
  sb: 0,
  bout_number: null,
  mid: 0,
});

const koRoundName = (R: number, r: number) => {
  const d = R - r;
  return d === 0 ? "Chung kết" : d === 1 ? "Bán kết" : d === 2 ? "Tứ kết" : d === 3 ? "Vòng 1/8" : `Vòng ${r}`;
};

/** Builds a KO bracket from first-round slots (null = bye). Replaces the category's matches. */
export function buildKO(db: MockData, c: Category, slots: (Registration | null)[]) {
  db.matches = db.matches.filter((m) => m.catId !== c.id);
  const size = slots.length;
  const R = Math.log2(size);
  let prev: Match[] = [];
  for (let i = 0; i < size / 2; i++) {
    const a = slots[i * 2];
    const b = slots[i * 2 + 1];
    const bye = !a || !b;
    prev.push({
      ...blankMatch(c),
      id: `m_${hex()}`,
      round_number: 1,
      roundLabel: koRoundName(R, 1),
      roundSize: size,
      branchPosition: i,
      red: a || b,
      blue: bye ? null : b,
      bye,
      status: bye ? "BYE" : "SCHEDULED",
      win_corner: bye ? "RED" : null,
    });
  }
  const rounds = [{ label: koRoundName(R, 1), matches: prev }];
  for (let r = 2; r <= R; r++) {
    const cur: Match[] = [];
    for (let i = 0; i < prev.length / 2; i++) {
      const m: Match = {
        ...blankMatch(c),
        id: `m_${hex()}`,
        round_number: r,
        roundLabel: koRoundName(R, r),
        roundSize: size / 2 ** (r - 1),
        branchPosition: i,
        redFeed: prev[i * 2],
        blueFeed: prev[i * 2 + 1],
        red: null,
        blue: null,
      };
      m.red = winnerOf(m.redFeed!);
      m.blue = winnerOf(m.blueFeed!);
      cur.push(m);
    }
    rounds.push({ label: koRoundName(R, r), matches: cur });
    prev = cur;
  }
  rounds.forEach((rd) => rd.matches.forEach((m) => !m.bye && db.matches.push(m)));
  db.brackets[c.id] = {
    type: "KO",
    rounds,
    participants: slots.filter((x): x is Registration => !!x),
    R,
  };
}

/**
 * Draws a new bracket. KO: random order, optionally spreading clubs apart (round-robin by club),
 * byes go to the first pairs. RR: circle method.
 */
export function makeBracket(db: MockData, c: Category, part: Registration[], avoidSameClub: boolean) {
  db.matches = db.matches.filter((m) => m.catId !== c.id);
  if (c.bracket_type === "ROUND_ROBIN") {
    const list: (Registration | null)[] = [...part];
    if (list.length % 2) list.push(null);
    const rounds = [];
    for (let r = 0; r < list.length - 1; r++) {
      const ms: Match[] = [];
      for (let i = 0; i < list.length / 2; i++) {
        const a = list[i];
        const b = list[list.length - 1 - i];
        if (a && b)
          ms.push({
            ...blankMatch(c),
            id: `m_${hex()}`,
            round_number: r + 1,
            roundLabel: `Vòng ${r + 1}`,
            roundSize: part.length,
            branchPosition: i,
            red: a,
            blue: b,
            rr: true,
          });
      }
      rounds.push({ label: `Vòng ${r + 1}`, matches: ms });
      list.splice(1, 0, list.pop()!);
    }
    rounds.forEach((rd) => rd.matches.forEach((m) => db.matches.push(m)));
    db.brackets[c.id] = { type: "RR", rounds, participants: part };
    return;
  }
  let size = 2;
  while (size < part.length) size *= 2;
  const byes = size - part.length;
  let pool = [...part].sort(() => Math.random() - 0.5);
  if (avoidSameClub) {
    const byUnit: Record<number, Registration[]> = {};
    pool.forEach((r) => (byUnit[personOf(db, r).unit_id] ??= []).push(r));
    const keys = Object.keys(byUnit).sort((a, b) => byUnit[+b].length - byUnit[+a].length);
    pool = [];
    for (let more = true; more;) {
      more = false;
      keys.forEach((k) => {
        const next = byUnit[+k].shift();
        if (next) {
          pool.push(next);
          more = true;
        }
      });
    }
  }
  const slots: (Registration | null)[] = Array(size).fill(null);
  let pi = 0;
  for (let i = 0; i < size / 2; i++) slots[i * 2] = pool[pi++];
  for (let i = byes; i < size / 2; i++) slots[i * 2 + 1] = pool[pi++];
  buildKO(db, c, slots);
}

/** Records (or corrects) a result and advances the winner. Returns what the operator should know. */
export function recordResult(db: MockData, m: Match, input: ResultInput): Notice[] {
  const before = winnerOf(m);
  Object.assign(m, {
    win_corner: input.winCorner,
    result_type: input.resultType,
    finish_round: input.finishRound,
    finish_time: input.finishTime,
    win_method_desc: input.description,
    status: "FINISHED",
  });
  const after = winnerOf(m);
  const notices: Notice[] = [];
  const next = db.matches.find((x) => x.redFeed === m || x.blueFeed === m);
  if (next) {
    const k = next.redFeed === m ? "red" : "blue";
    const no = `#${next.bout_number ?? "?"}`;
    if (next.status === "FINISHED" && before !== after)
      notices.push({
        text: `Trận ${no} đã đấu với VĐV cũ. VĐV cũ bị rút khỏi trận tiếp theo — cần kiểm tra lại kết quả trận ${no}.`,
        tone: "err",
      });
    else if (after)
      notices.push({
        text: `Nhánh đấu đã cập nhật: ${personOf(db, after).full_name} vào ${next.roundLabel.toLowerCase()} (trận #${next.bout_number ?? "chưa có số"}).`,
        tone: "info",
      });
    else
      notices.push({
        text: `Trận hòa/không kết quả: nhánh đấu chưa tiến, trận ${no} vẫn chờ người thắng.`,
        tone: "warn",
      });
    next[k] = after;
  } else if (!m.rr)
    notices.push({
      text: "Đây là trận chung kết: kết quả chung cuộc và huy chương được tính lại.",
      tone: "info",
    });
  notices.push({
    text: "Màn chấm điểm của trọng tài đang mở không tự cập nhật — báo trọng tài tải lại. Màn khán giả tự làm mới theo chu kỳ.",
    tone: "warn",
  });
  return notices;
}

/** "O18", "U16"… when the range matches a preset, else a free range. */
export function ageGroupOf(db: MockData, c: Pick<Category, "age_min" | "age_max">): string {
  for (const [k, [min, max]] of Object.entries(db.PRE)) if (min === c.age_min && max === c.age_max) return k;
  if (c.age_min == null && c.age_max == null) return "Mọi lứa";
  return `${c.age_min ?? ""}–${c.age_max ?? ""} tuổi`;
}
