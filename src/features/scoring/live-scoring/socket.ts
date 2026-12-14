"use client";

import { io, type Socket } from "socket.io-client";
import { create } from "zustand";
import type { OutboxStatus } from "@/api/scoring/venue";
import { messageForCode } from "@/lib/http/errors";
import { clearDeskToken, VENUE_URL } from "@/lib/venue-mode";
import { toast } from "@/store/toast";
import { blankStats, NO_MATCH, scoringKey, type JudgeBoard, type JudgePos, type LiveState } from "./model";
import { settleSent, sheetKey } from "./score-inflight";
import { useLive } from "./store";

// Kênh realtime với laptop sân (chế độ venue): venue giữ trạng thái trận, mỗi tab nhận sự kiện `state` rồi ghi vào
// store useLive. Phần riêng của từng tab (step, judge, pin, pinPos, pair) không có trong `state` nên không bị ghi đè;
// riêng máy giám định thì bảng chấm `judge` lấy từ phiếu của ghế mình trong `state`.
// Lệnh dùng tên sự kiện của MMA (timer_start, submit_pin, approve_judge, score_update…), venue trả ack {ok, code}.

/** desk: bàn, Tablet; judge: máy giám định đã ghép ghế; pending: máy giám định đang nhập PIN; display: màn chiếu. */
export type VenueRole = "desk" | "display" | "pending" | "judge";

/** Trận venue ghép từ các khóa Redis (toMatchView ở BE, features/matches); roundCount là số hiệp chính của trận. */
type LiveView = Omit<LiveState, "step" | "judge" | "pin" | "pinPos" | "pair"> & { roundCount: number };
type StateEvent = { state: LiveView | null; serverNow: number; outbox: OutboxStatus };

/** online: đang nối venue; offline: mất nối (venue tắt), socket tự nối lại; denied: venue từ chối (phiên hết hạn). */
export type VenueLink = "connecting" | "online" | "offline" | "denied";

/** `outbox`: tình trạng hàng lệnh lên cloud theo `state` gần nhất của kết nối hiện tại; null khi chưa nhận hoặc mất nối. */
export const useVenueStatus = create<{ link: VenueLink; outbox: OutboxStatus | null }>(() => ({
  link: "connecting",
  outbox: null,
}));

// Giờ laptop − giờ máy này (ms), đo lại mỗi lần nhận `state`. Đồng hồ lưu mốc theo giờ laptop nên mọi màn tính giờ
// còn lại bằng nowMs() để chạy khớp nhau.
let skewMs = 0;

/** Giờ hiện tại theo đồng hồ của laptop sân (backend giả: đúng Date.now()). */
export const nowMs = () => Date.now() + skewMs;

// ── Phiên ghế giám định: sessionStorage của tab (mỗi tablet một ghế; thử nhiều ghế trên một máy bằng nhiều tab) ──

const JUDGE_SESSION_KEY = "vijj_venue_judge";
export type JudgeSession = { judgeId: string; pos: JudgePos };

export function getJudgeSession(): JudgeSession | null {
  if (typeof window === "undefined") return null;
  try {
    return JSON.parse(sessionStorage.getItem(JUDGE_SESSION_KEY) ?? "null") as JudgeSession | null;
  } catch {
    return null;
  }
}

export function setJudgeSession(session: JudgeSession | null) {
  if (session) sessionStorage.setItem(JUDGE_SESSION_KEY, JSON.stringify(session));
  else sessionStorage.removeItem(JUDGE_SESSION_KEY);
}

// Mỗi tab giữ một socket cho mỗi (vai, token): Topbar và bàn điều khiển cùng dùng, không nhận `state` hai lần.
type Connection = { role: VenueRole; token: string | null; socket: Socket; users: number };
const connections = new Map<string, Connection>();

/** Nối socket tới origin của venue (đường /socket.io, không theo prefix api/venue); trả hàm nhả. */
export function connectVenue(role: VenueRole, token: string | null): () => void {
  const key = `${role}:${token ?? ""}`;
  let connection = connections.get(key);
  if (!connection) {
    connection = { role, token, socket: openSocket(role, token), users: 0 };
    connections.set(key, connection);
  }
  connection.users++;
  const current = connection;
  return () => {
    if (--current.users > 0) return;
    current.socket.disconnect();
    connections.delete(key);
  };
}

// Mất nối hay chưa nhận `state` của lần nối này thì không biết hàng lệnh lên cloud: badge hiện "chưa rõ".
function applyLink(role: VenueRole, link: VenueLink) {
  useVenueStatus.setState(link === "online" ? { link } : { link, outbox: null });
  if (role === "judge") useLive.setState((s) => ({ judge: { ...s.judge, conn: link === "online" ? "online" : "offline" } }));
}

function openSocket(role: VenueRole, token: string | null): Socket {
  const socket = io(new URL(VENUE_URL).origin, { auth: { role, token }, transports: ["websocket"] });
  const setLink = (link: VenueLink) => applyLink(role, link);
  socket.on("connect", () => setLink("online"));
  socket.on("disconnect", () => setLink("offline"));
  socket.on("connect_error", () => setLink("offline"));
  socket.on("auth_error", ({ code }: { code: string }) => {
    setLink("denied");
    // Phiên hết hạn hoặc bị thu hồi: xoá (nếu tab vẫn giữ đúng phiên này) để màn đưa về chỗ đăng nhập.
    if (code === "DESK_TOKEN_INVALID") clearDeskToken(token);
    if (code === "JUDGE_SESSION_INVALID") clearJudgeSession(token);
  });
  socket.on("state", (event: StateEvent) => {
    skewMs = event.serverNow - Date.now();
    useVenueStatus.setState({ outbox: event.outbox });
    const session = role === "judge" ? getJudgeSession() : null;
    const view = event.state;
    if (!view) return void useLive.setState(NO_MATCH);
    useLive.setState((s) => {
      if (!session) return view;
      const judge = boardOf(view, session.pos, s.judge);
      settleSent(sheetKey(view.matchId, view.round), judge);
      return { ...view, judge };
    });
  });
  // Máy chờ duyệt: bàn duyệt thì lưu phiên ghế rồi vào bảng chấm, từ chối thì nhập PIN mới.
  socket.on("pin_approved", ({ judgeId, position }: { judgeId: string; position: number }) => {
    const pos = `J${position}` as JudgePos;
    setJudgeSession({ judgeId, pos });
    useLive.setState((s) => ({ pair: "approved", judge: { ...s.judge, pos } }));
  });
  socket.on("pin_rejected", () => useLive.setState({ pair: "rejected" }));
  // Bàn gỡ ghế hoặc máy khác thay ghế: bỏ phiên, màn bảng chấm đưa về nhập PIN.
  socket.on("judge_removed", () => dropJudgeSeat(token));
  // Bàn duyệt hiệp khi ghế này chưa gửi phiếu: phiếu hiệp đó không được tính.
  socket.on("score_round_skipped", ({ round }: { round: number }) =>
    toast(`Hiệp ${round} đã được duyệt khi bạn chưa gửi phiếu, phiếu của bạn không được tính.`, "err"),
  );
  return socket;
}

function clearJudgeSession(judgeId: string | null) {
  if (judgeId && getJudgeSession()?.judgeId === judgeId) setJudgeSession(null);
}

// Ghế này không còn của máy (bàn gỡ, hoặc bàn đã sang giải khác): bỏ phiên, màn bảng chấm đưa về nhập PIN, và để
// `pair` về "idle" thì màn đăng nhập mới nhận PIN mới thay vì tự mở lại bảng chấm.
function dropJudgeSeat(judgeId: string | null) {
  clearJudgeSession(judgeId);
  applyLink("judge", "denied");
  useLive.setState({ pair: "idle" });
}

/** Nút "Thoát" của máy giám định: bỏ phiên ghế của tab và đưa ghép cặp về "idle" để nhập PIN mới. */
export function leaveJudgeSeat() {
  setJudgeSession(null);
  useLive.setState({ pair: "idle" });
}

// Bảng chấm của máy giám định = phiếu ghế mình ở hiệp đang chấm (chưa có phiếu thì toàn 0). Đã gửi / đã duyệt / bị
// bỏ qua thì khoá bảng ("submitted") như bản backend giả.
function boardOf(view: LiveView, pos: JudgePos, current: JudgeBoard): JudgeBoard {
  const sheet = view.rounds[scoringKey(view)]?.[pos];
  return {
    ...current,
    pos,
    red: sheet?.red ?? blankStats(),
    blue: sheet?.blue ?? blankStats(),
    state: sheet && sheet.state !== "scoring" ? "submitted" : "active",
  };
}

// Venue không trả lời trong khoảng này (venue tắt, mất nối) thì báo lỗi; lệnh không tự gửi lại.
const ACK_TIMEOUT_MS = 5000;

/** Ack của venue; lệnh bị từ chối có thể kèm dữ liệu (ví dụ số phiếu khi start_ot báo OT_CONFIRM_REQUIRED). */
export type VenueAck = { ok: true; next?: number | null } | ({ ok: false; code: string } & Record<string, unknown>);

/**
 * Gửi một lệnh qua socket vai `role` của tab, chờ ack. Mất nối thì báo ngay, không để socket.io gửi bù lúc nối lại.
 * Màn hình chỉ đổi khi venue phát `state` mới (không sửa store trước). Trả nguyên ack để màn gọi tự xử lý; `quiet`
 * không hiện toast cho các mã đó.
 */
export async function sendVenueAck(role: VenueRole, event: string, payload: object, quiet: string[] = []): Promise<VenueAck> {
  const connection = [...connections.values()].find((c) => c.role === role);
  const fail = (code: string): VenueAck => {
    if (!quiet.includes(code)) toast(messageForCode(code), "err");
    return { ok: false, code };
  };
  if (!connection) return fail(role === "judge" ? "JUDGE_SESSION_INVALID" : "DESK_TOKEN_INVALID");
  if (!connection.socket.connected) return fail("VENUE_TIMEOUT");
  let ack: VenueAck;
  try {
    ack = await connection.socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, payload);
  } catch {
    return fail("VENUE_TIMEOUT");
  }
  if (ack.ok) return ack;
  if (ack.code === "DESK_TOKEN_INVALID") clearDeskToken(connection.token);
  if (ack.code === "JUDGE_SESSION_INVALID") clearJudgeSession(connection.token);
  if (ack.code === "JUDGE_NOT_SEATED") dropJudgeSeat(connection.token);
  if (!quiet.includes(ack.code)) toast(messageForCode(ack.code), "err");
  return ack;
}

/** Như sendVenueAck nhưng chỉ trả mã lỗi (null = thành công). */
export const sendVenue = async (role: VenueRole, event: string, payload: object, quiet: string[] = []): Promise<string | null> => {
  const ack = await sendVenueAck(role, event, payload, quiet);
  return ack.ok ? null : ack.code;
};

/** Lệnh đồng hồ ràng buộc với hiệp đang hiện. */
type TimerEvent =
  | "timer_start" | "timer_pause" | "timer_reset" | "timer_adjust" | "timer_set_duration"
  | "takedown_start" | "takedown_stop" | "takedown_reset"
  | "break_start" | "break_stop" | "break_close" | "break_adjust";

/**
 * Lệnh đồng hồ của bàn, kèm đích {matchId, round} là trận và hiệp của đồng hồ đang hiển thị (venue từ chối nếu đồng
 * hồ đã sang hiệp khác). Hiệp đồng hồ có thể đi trước hiệp đang chấm điểm khi bàn chưa duyệt. Trả mã từ chối, null
 * khi venue nhận lệnh.
 */
export async function sendTimerCommand(event: TimerEvent, payload?: { seconds: number }): Promise<string | null> {
  const { matchId, round, timerRound } = useLive.getState();
  if (!matchId) {
    toast(messageForCode("NO_MATCH_OPEN"), "err");
    return "NO_MATCH_OPEN";
  }
  return sendVenue("desk", event, { matchId: Number(matchId), round: timerRound ?? round, ...payload });
}
