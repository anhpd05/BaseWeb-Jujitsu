import { create } from "zustand";
import { pad2 } from "@/lib/format";
import { VENUE_MODE } from "@/lib/venue-mode";
import { blankStats, initialLive, mainRemaining, NO_MATCH, subRemaining, type Corner, type JudgePos, type LiveState, type LogLine, type ScoreState, type Stats } from "./model";

// The live state of the mat being run (clock, judges, scores). In production this is the realtime channel
// (WebSocket / SSE) that every screen subscribes to; here a client store plays the server so the head-judge
// console, the displays and the judge tablets stay in sync with each other.

type Actions = {
  patch: (o: Partial<LiveState> | ((l: LiveState) => Partial<LiveState>)) => void;
  log: (message: string, actor?: string, pos?: string) => void;
  /** Called once with the running match: records its id and bout number in the log. */
  adopt: (matchId: string, bout: number | null) => void;
  /** Load a match onto the mat (fresh clock and rounds). */
  enterMatch: (matchId: string, bout: number | null) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
  adjust: (dir: 1 | -1) => void;
  toggleBreak: () => void;
  toggleTakedown: () => void;
  pauseTakedown: () => void;
  toggleMedical: (c: Corner) => void;
  /** Cộng (+1) hoặc trừ (−1) một giây vào thời gian y tế còn lại của một góc; đã dùng luôn nằm trong 0…180 giây. */
  adjustMedical: (c: Corner, d: 1 | -1) => void;
  nextRound: () => void;
  startOvertime: () => void;
  resetAll: () => void;
  setRoundDisplay: (round: string, on: boolean) => void;
  setScoreState: (round: string, pos: JudgePos, state: ScoreState) => void;
  removeJudge: (pos: JudgePos) => void;
  approvePair: (pos: JudgePos) => void;
  rejectPair: (pos: JudgePos) => void;
  /** Judge tablet. */
  bump: (c: Corner, k: Exclude<keyof Stats, "fin">, d: 1 | -1) => void;
  setFinish: (c: Corner, f: "KO" | "TKO" | "SUB") => void;
  sendScores: () => void;
  /** Giám định mở lại phiếu đã gửi để sửa; phiếu đã được duyệt thì không mở lại được. */
  reopen: () => void;
  newRound: () => void;
};

const stamp = () => {
  const t = new Date();
  return `${pad2(t.getHours())}:${pad2(t.getMinutes())}:${pad2(t.getSeconds())}`;
};

const locked = (l: LiveState) => l.judge.state === "submitted" || l.judge.state === "sending";

export const useLive = create<LiveState & Actions>((set, get) => {
  const patch: Actions["patch"] = (o) => set((s) => (typeof o === "function" ? o(s) : o));
  const log: Actions["log"] = (message, actor = "Trọng tài chính", pos = "—") => set((s) => ({ logs: [[stamp(), actor, pos, message] as LogLine, ...s.logs].slice(0, 40) }));
  const roundScores = (s: LiveState, round: string | number) => s.rounds[round] ?? {};

  return {
    // Chế độ venue: trạng thái trận đến từ socket; trước snapshot đầu tiên để trống.
    ...initialLive(),
    ...(VENUE_MODE && NO_MATCH),
    patch,
    log,
    adopt: (matchId, bout) =>
      set((s) => (s.matchId ? s : { matchId, logs: s.logs.map((l) => (l[3] === "Vào chấm trận" ? ([l[0], l[1], l[2], `Vào chấm trận #${bout ?? "?"}`] as LogLine) : l)) })),
    enterMatch: (matchId, bout) => {
      set((s) => ({ matchId, rem: s.base, status: "IDLE", t0: null, round: 1, ot: false, otUsed: false, rounds: { 1: {} } }));
      log(`Vào chấm trận #${bout ?? "?"}`);
    },
    start: () => {
      const l = get();
      if (l.status === "RUNNING") return;
      set({ status: "RUNNING", t0: Date.now() });
      log(`${l.status === "PAUSED" ? "Tiếp tục" : "Bắt đầu"} đồng hồ ${l.ot ? "OT" : `hiệp ${l.round}`}`);
    },
    pause: () => {
      const l = get();
      if (l.status !== "RUNNING") return;
      set({ status: "PAUSED", rem: mainRemaining(l, Date.now()), t0: null });
      log("Tạm dừng đồng hồ");
    },
    reset: () => {
      set((s) => ({ status: "IDLE", rem: s.base, t0: null }));
      log("Đặt lại đồng hồ hiệp");
    },
    adjust: (dir) =>
      set((s) => {
        const running = s.status === "RUNNING";
        const cur = running ? mainRemaining(s, Date.now()) : s.rem;
        return { rem: Math.max(0, cur + dir * s.step), t0: running ? Date.now() : null };
      }),
    toggleBreak: () => set((s) => ({ brk: s.brk.on ? { on: false, base: 60, rem: 60, t0: null } : { on: true, base: 60, rem: 60, t0: Date.now() } })),
    toggleTakedown: () => set((s) => ({ td: s.td.on ? { on: false, base: 20, rem: 20, t0: null } : { on: true, base: 20, rem: 20, t0: Date.now() } })),
    pauseTakedown: () => set((s) => ({ td: s.td.t0 ? { ...s.td, rem: subRemaining(s.td, Date.now()), t0: null } : { ...s.td, t0: Date.now() } })),
    toggleMedical: (c) =>
      set((s) => {
        const m = s.med[c];
        const n = m.on ? { used: m.used + (Date.now() - (m.t0 ?? Date.now())) / 1000, on: false, t0: null } : { used: m.used, on: true, t0: Date.now() };
        return { med: { ...s.med, [c]: n } };
      }),
    adjustMedical: (c, d) =>
      set((s) => {
        const m = s.med[c];
        const used = Math.min(180, Math.max(0, m.used - d));
        return { med: { ...s.med, [c]: { ...m, used } } };
      }),
    nextRound: () => {
      const l = get();
      set((s) => ({ round: s.round + 1, rem: s.base, status: "IDLE", t0: null, rounds: { ...s.rounds, [s.round + 1]: {} } }));
      log(`Chuyển sang hiệp ${l.round + 1}`);
    },
    startOvertime: () => {
      set((s) => ({ ot: true, otUsed: true, rem: 60, base: 60, status: "IDLE", t0: null, rounds: { ...s.rounds, OT: s.rounds.OT ?? {} } }));
      log("Bắt đầu hiệp phụ (OT)");
    },
    resetAll: () => {
      set((s) => ({ ...initialLive(), rounds: { 1: {} }, matchId: s.matchId, judges: s.judges, logs: s.logs }));
      log("Đặt lại toàn bộ dữ liệu vận hành trận");
    },
    setRoundDisplay: (round, on) => set((s) => ({ rounds: { ...s.rounds, [round]: { ...roundScores(s, round), display: on } } })),
    setScoreState: (round, pos, state) => {
      set((s) => {
        const cur = roundScores(s, round)[pos];
        return cur ? { rounds: { ...s.rounds, [round]: { ...roundScores(s, round), [pos]: { ...cur, state } } } } : {};
      });
      log(`${state === "approved" ? "Duyệt" : "Bỏ qua"} điểm ${pos} hiệp ${round}`);
    },
    removeJudge: (pos) => {
      set((s) => ({ judges: s.judges.map((j) => (j.pos === pos ? { pos, name: "", online: false } : j)) }));
      log(`Gỡ giám định ${pos}`, "Trọng tài chính", pos);
    },
    approvePair: (pos) => {
      const p = get().pending.find((x) => x.pos === pos);
      if (!p) return;
      set((s) => ({ pending: s.pending.filter((x) => x !== p), judges: s.judges.map((j) => (j.pos === pos ? { pos, name: p.name, online: true } : j)) }));
      log(`Duyệt ghép ${p.name} vào ${pos}`, "Trọng tài chính", pos);
    },
    rejectPair: (pos) => {
      set((s) => ({ pending: s.pending.filter((x) => x.pos !== pos) }));
      log(`Từ chối yêu cầu ghép ${pos}`, "Trọng tài chính", pos);
    },
    bump: (c, k, d) =>
      set((s) => (locked(s) ? {} : { judge: { ...s.judge, [c]: { ...s.judge[c], [k]: Math.max(0, s.judge[c][k] + d) } } })),
    setFinish: (c, f) =>
      set((s) => {
        if (locked(s)) return {};
        const other: Corner = c === "red" ? "blue" : "red";
        return { judge: { ...s.judge, [c]: { ...s.judge[c], fin: s.judge[c].fin !== f ? f : "" }, [other]: { ...s.judge[other], fin: "" } } };
      }),
    sendScores: () => {
      if (locked(get())) return;
      set((s) => ({ judge: { ...s.judge, state: "sending" } }));
      setTimeout(() => {
        const cur = get();
        const err = cur.judge.conn !== "online";
        set((s) => ({
          judge: { ...s.judge, state: err ? "error" : "submitted" },
          rounds: err ? s.rounds : { ...s.rounds, [s.round]: { ...roundScores(s, s.round), [s.judge.pos]: { red: s.judge.red, blue: s.judge.blue, state: "sent" as const } } },
        }));
        if (!err) log(`${cur.judge.pos} gửi điểm hiệp ${cur.round}`, cur.judge.pos, cur.judge.pos);
      }, 900);
    },
    reopen: () => {
      const l = get();
      const cur = roundScores(l, l.round)[l.judge.pos];
      if (l.judge.state !== "submitted" || cur?.state !== "sent") return;
      set((s) => ({ judge: { ...s.judge, state: "active" }, rounds: { ...s.rounds, [s.round]: { ...roundScores(s, s.round), [s.judge.pos]: { ...cur, state: "scoring" as const } } } }));
      log(`${l.judge.pos} mở lại phiếu hiệp ${l.round} để sửa`, l.judge.pos, l.judge.pos);
    },
    newRound: () => set((s) => ({ judge: { ...s.judge, state: "active", red: blankStats(), blue: blankStats() } })),
  };
});

/** Judge pairing request (PIN given by the head judge). Resolves after the simulated approval round trip. */
export function requestPairing() {
  const { pin, patch } = useLive.getState();
  if (!/^\d{6}$/.test(pin)) return patch({ pair: "badpin" });
  if (pin === "111111") return patch({ pair: "used" });
  patch({ pair: "waiting" });
  setTimeout(() => {
    const s = useLive.getState();
    if (s.pin === "000000") return s.patch({ pair: "rejected" });
    s.patch((x) => ({ pair: "approved", judge: { ...x.judge, pos: x.pinPos } }));
  }, 1800);
}
