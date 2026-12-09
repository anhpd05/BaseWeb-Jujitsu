"use client";

import { io, type Socket } from "socket.io-client";
import { create } from "zustand";
import type { OutboxStatus } from "@/api/scoring/venue";
import { messageForCode } from "@/lib/http/errors";
import { clearDeskToken, VENUE_URL } from "@/lib/venue-mode";
import { toast } from "@/store/toast";
import { NO_MATCH, type LiveState } from "./model";
import { useLive } from "./store";

// Kênh realtime với laptop sân (chế độ venue): venue giữ trạng thái trận, mỗi tab nhận sự kiện `state` rồi ghi vào
// store useLive. Phần riêng của từng tab (step, judge, pin, pinPos, pair) không có trong `state` nên không bị ghi đè.
// Bàn và Tablet gửi lệnh đồng hồ bằng sự kiện tên giống MMA (timer_start…), venue trả ack {ok, code}.

export type VenueRole = "desk" | "display";

/** Trận venue ghép từ các khóa Redis (toLiveView ở BE); roundCount là số hiệp chính của trận. */
type LiveView = Omit<LiveState, "step" | "judge" | "pin" | "pinPos" | "pair"> & { roundCount: number };
type StateEvent = { state: LiveView | null; serverNow: number; outbox: OutboxStatus };

/** online: đang nối venue; offline: mất nối (venue tắt), socket tự nối lại; denied: venue từ chối (token bàn hết hạn). */
export type VenueLink = "connecting" | "online" | "offline" | "denied";

export const useVenueStatus = create<{ link: VenueLink; outbox: OutboxStatus }>(() => ({
  link: "connecting",
  outbox: { pending: 0, error: null },
}));

// Giờ laptop − giờ máy này (ms), đo lại mỗi lần nhận `state`. Đồng hồ lưu mốc theo giờ laptop nên mọi màn tính giờ
// còn lại bằng nowMs() để chạy khớp nhau.
let skewMs = 0;

/** Giờ hiện tại theo đồng hồ của laptop sân (backend giả: đúng Date.now()). */
export const nowMs = () => Date.now() + skewMs;

// Mỗi tab giữ một socket cho mỗi (vai, token): Topbar và bàn điều khiển cùng dùng, không nhận `state` hai lần.
type Connection = { role: VenueRole; token: string | null; socket: Socket; users: number };
const connections = new Map<string, Connection>();

/** Nối socket tới origin của venue (đường /socket.io, không theo prefix api/venue); trả hàm nhả. */
export function connectVenue(role: VenueRole, deskToken: string | null): () => void {
  const key = `${role}:${deskToken ?? ""}`;
  let connection = connections.get(key);
  if (!connection) {
    connection = { role, token: deskToken, socket: openSocket(role, deskToken), users: 0 };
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

function openSocket(role: VenueRole, deskToken: string | null): Socket {
  const socket = io(new URL(VENUE_URL).origin, { auth: { role, token: deskToken }, transports: ["websocket"] });
  const setLink = (link: VenueLink) => useVenueStatus.setState({ link });
  socket.on("connect", () => setLink("online"));
  socket.on("disconnect", () => setLink("offline"));
  socket.on("connect_error", () => setLink("offline"));
  socket.on("auth_error", ({ code }: { code: string }) => {
    setLink("denied");
    // Token bàn hết hạn hoặc đã rời bàn: xoá (nếu tab vẫn giữ đúng token này) để AuthProvider đưa về /login.
    if (code === "DESK_TOKEN_INVALID") clearDeskToken(deskToken);
  });
  socket.on("state", (event: StateEvent) => {
    skewMs = event.serverNow - Date.now();
    useLive.setState(event.state ?? NO_MATCH);
    useVenueStatus.setState({ outbox: event.outbox });
  });
  return socket;
}

// Venue không trả lời trong khoảng này (venue tắt, mất nối) thì báo lỗi; lệnh không tự gửi lại.
const ACK_TIMEOUT_MS = 5000;

export type TimerEvent = "timer_start" | "timer_pause" | "timer_reset" | "timer_adjust" | "timer_set_duration";
type Ack = { ok: true } | { ok: false; code: string };

/**
 * Gửi lệnh đồng hồ qua socket vai desk của tab, kèm đích {matchId, round} là trận và hiệp đang hiển thị (venue từ chối
 * nếu đồng hồ đã sang hiệp khác). Mất nối thì báo ngay, không để socket.io gửi bù lúc nối lại. Màn hình chỉ đổi khi
 * venue phát `state` mới (không sửa store trước); venue từ chối hoặc không trả lời thì hiện toast.
 */
export async function sendTimerCommand(event: TimerEvent, payload?: { seconds: number }): Promise<void> {
  const desk = [...connections.values()].find((connection) => connection.role === "desk");
  if (!desk) return void toast(messageForCode("DESK_TOKEN_INVALID"), "err");
  if (!desk.socket.connected) return void toast(messageForCode("VENUE_TIMEOUT"), "err");
  const { matchId, round } = useLive.getState();
  if (!matchId) return void toast(messageForCode("NO_MATCH_OPEN"), "err");
  let ack: Ack;
  try {
    ack = await desk.socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, { matchId: Number(matchId), round, ...payload });
  } catch {
    return void toast(messageForCode("VENUE_TIMEOUT"), "err");
  }
  if (ack.ok) return;
  if (ack.code === "DESK_TOKEN_INVALID") clearDeskToken(desk.token);
  toast(messageForCode(ack.code), "err");
}
