import { pad2 } from "@/lib/format";

// Live scoring model. The rules here are the MMA engine the legacy system uses; Jujitsu rules are not decided yet.

export type Corner = "red" | "blue";
/** Ba ghế giám định mỗi sàn (như JUDGE_SEAT_COUNT của venue). */
export type JudgePos = "J1" | "J2" | "J3";
export const JUDGE_POSITIONS: JudgePos[] = ["J1", "J2", "J3"];

/** One judge's raw counters for one corner. */
/** `warn` (cảnh cáo) chỉ ghi nhận để in phiếu như mma, không đổi điểm. */
export type Stats = { oob: number; minus: number; warn: number; plus2: number; td: number; str: number; fin: "" | "KO" | "TKO" | "SUB" };
export const blankStats = (): Stats => ({ oob: 0, minus: 0, warn: 0, plus2: 0, td: 0, str: 0, fin: "" });

/** Tiêu chí chấm theo thứ tự giám định đếm; một bảng nhãn cho bảng chấm giám định và các màn trọng tài chính. */
export const CRITERIA = [
  ["Ra ngoài biên", "oob"],
  ["Trừ điểm (−1)", "minus"],
  ["Cảnh cáo", "warn"],
  ["Cộng 2 điểm (+2)", "plus2"],
  ["Ném ngã (+1)", "td"],
  ["Đòn đánh (+1)", "str"],
] as const;

const stats = (o: Partial<Stats>): Stats => ({ ...blankStats(), ...o });

export type ScoreState = "scoring" | "sent" | "approved" | "skipped";
/**
 * `win`: điểm thắng hiệp đã chốt khi duyệt (venue; bàn có thể đã sửa tay). Không có thì tính từ số đếm.
 * `resubmit`: phiếu đang sửa lại sau khi đã nộp (venue); bàn duyệt hiệp lúc này thì bản hiện tại được tính.
 */
export type JudgeScore = { red: Stats; blue: Stats; state: ScoreState; win?: { red: number; blue: number }; resubmit?: true };

/** Phiếu được tính khi bàn duyệt hiệp (luật approveRound của venue): đã gửi, hoặc đã nộp rồi mở lại để sửa. */
export const countsOnApprove = (x: JudgeScore | undefined) => !!x && (x.state === "sent" || (x.state === "scoring" && !!x.resubmit));
export type RoundScores = { display?: boolean } & Partial<Record<JudgePos, JudgeScore>>;

/** Kết quả trận venue lưu khi bàn ghi kết quả (tên trường như update_match_result của MMA). */
export type MatchResult = {
  win_corner: "RED" | "BLUE";
  result_type: string | null;
  finish_round: number | null;
  finish_time: string | null;
  win_method_desc: string | null;
};

export type ClockStatus = "IDLE" | "RUNNING" | "PAUSED" | "STOPPED";
export type SubTimer = { on: boolean; base: number; t0: number | null; rem: number };
export type Medical = { used: number; on: boolean; t0: number | null };
export type LogLine = [time: string, actor: string, pos: string, message: string];

export type JudgeSeat = { pos: JudgePos; name: string; online: boolean };
/** Yêu cầu ghép ghế chờ duyệt; `token`: pendingToken của venue (backend giả không có). */
export type PendingPair = { pos: JudgePos; name: string; at: string; token?: string };
export type PairState = "idle" | "badpin" | "used" | "waiting" | "rejected" | "approved";
export type ConnState = "online" | "reconnecting" | "offline";
export type JudgeBoardState = "active" | "sending" | "submitted" | "error";

/** What the judge's own tablet holds. */
export type JudgeBoard = { pos: JudgePos; red: Stats; blue: Stats; state: JudgeBoardState; conn: ConnState };

export type LiveState = {
  /** Match being run on the mat, null until picked. */
  matchId: string | null;
  base: number;
  rem: number;
  status: ClockStatus;
  t0: number | null;
  step: number;
  round: number;
  otUsed: boolean;
  ot: boolean;
  brk: SubTimer;
  td: SubTimer;
  med: { red: Medical; blue: Medical };
  judges: JudgeSeat[];
  pending: PendingPair[];
  rounds: Record<string, RoundScores>;
  /** Số hiệp chính của trận, venue gửi kèm state (backend giả không có). */
  roundCount?: number;
  /** Hiệp của đồng hồ (venue): hết giờ thì đồng hồ sang hiệp sau trước khi bàn duyệt; backend giả dùng `round`. */
  timerRound?: number;
  /** Trận đã có kết quả (venue): mọi lệnh chấm, đồng hồ bị từ chối. */
  ended?: boolean;
  result?: MatchResult | null;
  logs: LogLine[];
  pin: string;
  pinPos: JudgePos;
  pair: PairState;
  judge: JudgeBoard;
};

export function initialLive(): LiveState {
  return {
    matchId: null,
    base: 300,
    rem: 300,
    status: "PAUSED",
    t0: null,
    step: 10,
    round: 1,
    otUsed: false,
    ot: false,
    brk: { on: false, base: 60, t0: null, rem: 60 },
    td: { on: false, base: 20, t0: null, rem: 20 },
    med: { red: { used: 34, on: false, t0: null }, blue: { used: 0, on: false, t0: null } },
    judges: [
      { pos: "J1", name: "Trần Văn Khải", online: true },
      { pos: "J2", name: "Lê Minh Châu", online: true },
      { pos: "J3", name: "Nguyễn Thị Thu", online: true },
    ],
    pending: [],
    rounds: {
      1: {
        display: true,
        J1: { red: stats({ plus2: 1, td: 2, str: 3 }), blue: stats({ td: 1, str: 2, minus: 1 }), state: "approved" },
        J2: { red: stats({ plus2: 1, td: 1, str: 4 }), blue: stats({ td: 2, str: 1 }), state: "sent" },
        J3: { red: stats({ td: 2, str: 2 }), blue: stats({ plus2: 1, str: 1, oob: 1 }), state: "scoring" },
      },
    },
    logs: [
      ["09:29:40", "Trọng tài chính", "—", "Bắt đầu hiệp 1"],
      ["09:28:12", "Trọng tài chính", "—", "Vào chấm trận"],
      ["09:28:02", "J1", "J1", "Đã ghép thành công"],
      ["09:27:55", "J2", "J2", "Đã ghép thành công"],
      ["09:27:51", "J3", "J3", "Đã ghép thành công"],
    ],
    pin: "",
    pinPos: "J2",
    pair: "idle",
    judge: { pos: "J2", red: stats({ plus2: 1, td: 1, str: 4 }), blue: stats({ td: 2, str: 1 }), state: "active", conn: "online" },
  };
}

/** Chế độ venue, chưa có trận từ laptop: phần dùng chung để trống, không hiện dữ liệu mẫu của initialLive(). */
export const NO_MATCH: Partial<LiveState> = {
  matchId: null,
  status: "IDLE",
  t0: null,
  round: 1,
  timerRound: 1,
  ot: false,
  otUsed: false,
  med: { red: { used: 0, on: false, t0: null }, blue: { used: 0, on: false, t0: null } },
  judges: [],
  pending: [],
  rounds: { 1: {} },
  logs: [],
  ended: false,
  result: null,
};

// ---------- scoring formulas ----------

/** Technical points: 2 × (+2) + takedowns + strikes. */
export const technical = (s: Stats) => 2 * s.plus2 + s.td + s.str;

/**
 * Điểm thắng hiệp theo computeDerived của MMA (venue tính cùng công thức): chênh điểm kỹ thuật 0 → 10-10, ≤10 → 10-9,
 * ≤20 → 10-8, >20 → 10-7; trừ điểm trừ vào điểm thắng; ra biên ≥ 3 hoặc trừ điểm ≥ 2 thì điểm thắng 0.
 */
export function winningPoints(a: Stats, b: Stats) {
  const ta = technical(a);
  const tb = technical(b);
  const d = Math.abs(ta - tb);
  const lo = d === 0 ? 10 : d <= 10 ? 9 : d <= 20 ? 8 : 7;
  const score = (s: Stats, base: number) => (s.oob >= 3 || s.minus >= 2 ? 0 : Math.max(0, base - s.minus));
  return { red: score(a, ta >= tb ? 10 : lo), blue: score(b, ta >= tb ? lo : 10) };
}

/** Lý do điểm thắng của một góc về 0 theo luật trên (như cột Comment của MMA), không bị phạt thì "". */
export const zeroReason = (s: Stats) => (s.oob >= 3 ? "ra biên 3 lần" : s.minus >= 2 ? "trừ điểm 2 lần" : "");

/** Điểm thắng hiệp của một phiếu: điểm đã chốt khi duyệt nếu có, không thì tính từ số đếm. */
export const judgePoints = (x: JudgeScore) => x.win ?? winningPoints(x.red, x.blue);

/** Khóa hiệp đang chấm trong `rounds`: hiệp phụ là "OT". */
export const scoringKey = (l: Pick<LiveState, "ot" | "round">) => (l.ot ? "OT" : String(l.round));

// ---------- clocks ----------

export const mmss = (sec: number) => {
  const s = Math.max(0, Math.ceil(sec));
  return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
};

/** Seconds left on a sub-timer (break / takedown) at `now`. */
export const subRemaining = (t: SubTimer, now: number) => (t.t0 ? Math.max(0, t.rem - (now - t.t0) / 1000) : t.rem);

/** Seconds left on the round clock at `now`. */
export const mainRemaining = (l: Pick<LiveState, "status" | "rem" | "t0">, now: number) => (l.status === "RUNNING" && l.t0 ? Math.max(0, l.rem - (now - l.t0) / 1000) : l.rem);

export const medicalUsed = (m: Medical, now: number) => m.used + (m.on && m.t0 ? (now - m.t0) / 1000 : 0);

// ---------- aggregates ----------

/** Per-judge approved totals, vote counts and grand totals over all rounds (approved scores only). */
export function tally(l: Pick<LiveState, "rounds">) {
  const perJudge: Partial<Record<JudgePos, { red: number; blue: number }>> = {};
  Object.values(l.rounds).forEach((R) => {
    JUDGE_POSITIONS.forEach((j) => {
      const x = R[j];
      if (!x || x.state !== "approved") return;
      const w = judgePoints(x);
      const p = (perJudge[j] ??= { red: 0, blue: 0 });
      p.red += w.red;
      p.blue += w.blue;
    });
  });
  const votes = { red: 0, blue: 0, draw: 0 };
  const totals = { red: 0, blue: 0 };
  Object.values(perJudge).forEach((p) => {
    if (p!.red > p!.blue) votes.red++;
    else if (p!.blue > p!.red) votes.blue++;
    else votes.draw++;
    totals.red += p!.red;
    totals.blue += p!.blue;
  });
  return { perJudge, votes, totals };
}

/** Số ô cảnh cáo trên Trình chiếu 2 (cộng dồn cả trận, chặn ở số này). */
export const WARNING_BOXES = 5;

/** Giá trị lớn nhất mà quá nửa số phiếu ghi bằng hoặc cao hơn: 3 phiếu ra trung vị, 2 phiếu ra số nhỏ hơn, rỗng ra 0. */
const majority = (v: number[]) => (v.length ? [...v].sort((a, b) => b - a)[Math.floor(v.length / 2)] : 0);

/**
 * Cảnh cáo cả trận cho Trình chiếu 2, cùng quy tắc màn chiếu MMA; chỉ hiển thị, không đổi điểm. Hiệp có phiếu đã duyệt
 * lấy số đa số của các phiếu đã duyệt (ghế bị bỏ qua không tính). Hiệp đang chấm theo thời gian thực: mỗi ghế đang ngồi
 * một phiếu, tính đủ ít nhất 3 ghế (ghế thiếu là 0) để một cú bấm đầu hiệp chưa lên màn. Hiệp khác không tính.
 */
export function matchWarnings(l: Pick<LiveState, "rounds" | "judges" | "round" | "ot">) {
  const live = l.ot ? "OT" : String(l.round);
  const sum = { red: 0, blue: 0 };
  for (const [key, R] of Object.entries(l.rounds)) {
    const approved = JUDGE_POSITIONS.flatMap((j) => (R[j]?.state === "approved" ? [R[j]] : []));
    let votes: (JudgeScore | undefined)[];
    if (approved.length) votes = approved;
    else if (key === live) {
      votes = l.judges.filter((s) => s.online || s.name).map((s) => R[s.pos]);
      while (votes.length < 3) votes.push(undefined);
    } else continue;
    sum.red += majority(votes.map((x) => x?.red.warn ?? 0));
    sum.blue += majority(votes.map((x) => x?.blue.warn ?? 0));
  }
  return { red: Math.min(sum.red, WARNING_BOXES), blue: Math.min(sum.blue, WARNING_BOXES) };
}

export const STATUS_LABEL: Record<ClockStatus, string> = { IDLE: "Chờ", RUNNING: "Đang chạy", PAUSED: "Tạm dừng", STOPPED: "Đã dừng" };
export const STATUS_BADGE: Record<ClockStatus, "live" | "pending" | "outline"> = { IDLE: "outline", RUNNING: "live", PAUSED: "pending", STOPPED: "outline" };
