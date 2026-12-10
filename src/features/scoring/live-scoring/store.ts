import { create } from "zustand";
import { pad2 } from "@/lib/format";
import { VENUE_MODE } from "@/lib/venue-mode";
import { blankStats, breakRemaining, initialLive, LOCAL_ROUND_COUNT, mainRemaining, medicalUsed, newMedicalClocks, newRoundClocks, NO_MATCH, takedownRemaining, type Corner, type JudgePos, type LiveState, type LogLine, type Medical, type MedicalCorner, type ScoreState, type Stats } from "./model";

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
  startBreak: () => void;
  stopBreak: () => void;
  closeBreak: () => void;
  adjustBreak: (seconds: number) => void;
  startTakedown: () => void;
  stopTakedown: () => void;
  resetTakedown: () => void;
  startMedical: (c: MedicalCorner) => void;
  stopMedical: (c: MedicalCorner) => void;
  adjustMedical: (c: Corner, seconds: number) => void;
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
  /** Kết thúc trận mà sàn hết trận kế (backend giả): dừng đồng hồ chính và mọi đồng hồ phụ như venue khi ghi kết quả. */
  stopClocks: () => void;
};

const stamp = () => {
  const t = new Date();
  return `${pad2(t.getHours())}:${pad2(t.getMinutes())}:${pad2(t.getSeconds())}`;
};

const locked = (l: LiveState) => l.judge.state === "submitted" || l.judge.state === "sending";

// Backend giả hẹn nghỉ từ deadline của hiệp, không tính từ lúc tab thức lại.
const AUTO_BREAK_DELAY_MS = 5_000;
const SUB_CLOCK_ADJUST_MAX_SECONDS = 600;
const isAdjustment = (seconds: number) =>
  Number.isInteger(seconds) && seconds !== 0 && Math.abs(seconds) <= SUB_CLOCK_ADJUST_MAX_SECONDS;
const stoppedMedical = (m: Medical, now: number): Medical =>
  m.on ? { ...m, on: false, t0: null, used: medicalUsed(m, now) } : m;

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
      set((s) => ({ matchId, rem: s.base, status: "IDLE", t0: null, round: 1, timerRound: 1, ot: false, otUsed: false, rounds: { 1: {} }, ...newRoundClocks(), med: newMedicalClocks() }));
      log(`Vào chấm trận #${bout ?? "?"}`);
    },
    start: () => {
      const l = get();
      if (l.status === "RUNNING" || l.status === "STOPPED") return;
      set({ status: "RUNNING", t0: Date.now(), brk: { ...l.brk, on: false, t0: null, shown: false, frozen: null } });
      log(`${l.status === "PAUSED" ? "Tiếp tục" : "Bắt đầu"} đồng hồ ${l.ot ? "OT" : `hiệp ${l.timerRound ?? l.round}`}`);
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
    startBreak: () => set((s) => s.status === "RUNNING" ? s : { brk: { ...s.brk, on: true, t0: Date.now(), shown: true, frozen: null } }),
    stopBreak: () => set((s) => s.brk.on ? { brk: { ...s.brk, on: false, t0: null, frozen: breakRemaining(s.brk, Date.now()) } } : s),
    closeBreak: () => set((s) => ({ brk: { ...s.brk, shown: false } })),
    adjustBreak: (seconds) => {
      if (!isAdjustment(seconds)) return;
      set((s) => {
        const base = Math.max(0, s.brk.base + seconds);
        return { brk: { ...s.brk, base, rem: base } };
      });
    },
    startTakedown: () => set((s) => s.status === "STOPPED" ? s : { td: { ...s.td, on: true, rem: s.td.base, t0: Date.now() } }),
    stopTakedown: () => set((s) => s.td.on ? { td: { ...s.td, on: false, t0: null, rem: takedownRemaining(s.td, Date.now()) } } : s),
    resetTakedown: () => set((s) => ({ td: { ...s.td, on: false, t0: null, rem: s.td.base } })),
    startMedical: (c) => set((s) => {
      if (s.med[c].on) return s;
      const now = Date.now();
      return {
        med: { ...s.med, [c]: { ...s.med[c], on: true, t0: now } },
        ...(s.status === "RUNNING" ? { status: "PAUSED" as const, rem: mainRemaining(s, now), t0: null } : {}),
      };
    }),
    stopMedical: (c) => set((s) => s.med[c].on ? {
      med: { ...s.med, [c]: c === "both" ? { ...s.med.both, on: false, t0: null } : stoppedMedical(s.med[c], Date.now()) },
    } : s),
    adjustMedical: (c, seconds) => {
      if (!isAdjustment(seconds)) return;
      set((s) => ({ med: { ...s.med, [c]: { ...s.med[c], base: Math.max(0, s.med[c].base + seconds) } } }));
    },
    stopClocks: () =>
      set((s) => {
        const now = Date.now();
        return {
          ...(s.status === "RUNNING" ? { status: "PAUSED" as const, rem: mainRemaining(s, now), t0: null } : {}),
          brk: { ...s.brk, on: false, t0: null, shown: false, frozen: null },
          td: { ...s.td, on: false, t0: null, rem: s.td.base },
          med: { red: stoppedMedical(s.med.red, now), blue: stoppedMedical(s.med.blue, now), both: { ...s.med.both, on: false, t0: null } },
        };
      }),
    nextRound: () => {
      const l = get();
      set((s) => {
        const round = s.round + 1;
        // Nếu đồng hồ đã tự sang hiệp kế, bàn chỉ chuyển hiệp đang chấm, không hủy Break.
        const clock = s.timerRound === round ? {} : { timerRound: round, rem: s.base, status: "IDLE" as const, t0: null, ...newRoundClocks() };
        return { ...clock, round, rounds: { ...s.rounds, [round]: {} } };
      });
      log(`Chuyển sang hiệp ${l.round + 1}`);
    },
    startOvertime: () => {
      set((s) => ({ ot: true, otUsed: true, rem: 60, base: 60, status: "IDLE", t0: null, timerRound: (s.roundCount ?? LOCAL_ROUND_COUNT) + 1, ...newRoundClocks(), rounds: { ...s.rounds, OT: s.rounds.OT ?? {} } }));
      log("Bắt đầu hiệp phụ (OT)");
    },
    resetAll: () => {
      set((s) => ({ ...initialLive(), rounds: { 1: {} }, matchId: s.matchId, roundCount: s.roundCount, judges: s.judges, logs: s.logs }));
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

// Backend giả chạy cùng các deadline như venue; một timeout cho mốc sớm nhất, không phụ thuộc màn nào mở.
function localDeadline(t0: number | null, seconds: number) {
  return t0 === null ? Infinity : t0 + seconds * 1000;
}

if (!VENUE_MODE && typeof window !== "undefined") {
  let timer: ReturnType<typeof setTimeout> | undefined;
  useLive.subscribe((s, prev) => {
    if (s.status === prev.status && s.t0 === prev.t0 && s.rem === prev.rem && s.td === prev.td && s.brk === prev.brk) return;
    clearTimeout(timer);
    const mainEnd = localDeadline(s.t0, s.rem);
    const takedownEnd = localDeadline(s.td.t0, s.td.rem);
    const breakEnd = localDeadline(s.brk.t0, s.brk.base);
    const deadline = Math.min(mainEnd, takedownEnd, breakEnd);
    if (deadline === Infinity) return;
    timer = setTimeout(() => {
      const now = Date.now();
      const patch: Partial<LiveState> = {};
      if (takedownEnd <= now || mainEnd <= now) patch.td = newRoundClocks().td;
      if (breakEnd <= now) patch.brk = { ...s.brk, on: false, t0: null, shown: false, frozen: null };
      if (mainEnd <= now) {
        const round = s.timerRound ?? s.round;
        if (!s.ot && round < (s.roundCount ?? LOCAL_ROUND_COUNT)) {
          const brk = newRoundClocks().brk;
          const t0 = mainEnd + AUTO_BREAK_DELAY_MS;
          const on = t0 + brk.base * 1000 > now;
          Object.assign(patch, {
            status: "IDLE", t0: null, timerRound: round + 1, rem: s.base,
            brk: { ...brk, on, shown: on, t0: on ? t0 : null },
          });
        } else {
          Object.assign(patch, { status: "STOPPED", t0: null, rem: 0 });
        }
      }
      useLive.setState(patch);
    }, Math.max(0, Math.ceil(deadline - Date.now())));
  });
}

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
