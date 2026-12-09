"use client";

import { io } from "socket.io-client";
import { create } from "zustand";
import type { OutboxStatus } from "@/api/scoring/venue";
import { setDeskToken, VENUE_URL } from "@/lib/venue-mode";
import type { LiveState } from "./model";
import { useLive } from "./store";

// Kênh realtime với laptop sân (chế độ venue): venue giữ trạng thái trận, mỗi tab chỉ nhận sự kiện `state` rồi ghi vào
// store useLive. Phần riêng của từng tab (judge, pin, pinPos, pair) không nằm trong snapshot nên không bị ghi đè.

export type VenueRole = "desk" | "display";

/** Snapshot venue giữ ở venue:match:<id>:state; roundCount là số hiệp chính của trận. */
type LiveSnapshot = Omit<LiveState, "judge" | "pin" | "pinPos" | "pair"> & { roundCount: number };
type StateEvent = { state: LiveSnapshot | null; serverNow: number; outbox: OutboxStatus };

/** online: đang nối venue; offline: mất nối (venue tắt), socket tự nối lại; denied: venue từ chối (token bàn hết hạn). */
export type VenueLink = "connecting" | "online" | "offline" | "denied";

export const useVenueStatus = create<{ link: VenueLink; outbox: OutboxStatus }>(() => ({
  link: "connecting",
  outbox: { pending: 0, error: null },
}));

// Chưa mở trận: phần dùng chung về trống, không giữ dữ liệu mẫu của initialLive().
const NO_MATCH: Partial<LiveState> = {
  matchId: null,
  status: "IDLE",
  t0: null,
  round: 1,
  ot: false,
  otUsed: false,
  judges: [],
  pending: [],
  rounds: { 1: {} },
  logs: [],
};

/** Nối socket tới origin của venue (đường /socket.io, không theo prefix api/venue); trả hàm ngắt. */
export function connectVenue(role: VenueRole, deskToken: string | null): () => void {
  const socket = io(new URL(VENUE_URL).origin, { auth: { role, token: deskToken }, transports: ["websocket"] });
  const setLink = (link: VenueLink) => useVenueStatus.setState({ link });
  socket.on("connect", () => setLink("online"));
  socket.on("disconnect", () => setLink("offline"));
  socket.on("connect_error", () => setLink("offline"));
  socket.on("auth_error", ({ code }: { code: string }) => {
    setLink("denied");
    // Token bàn hết hạn: xoá để DeskGate hiện lại màn nhập mã.
    if (code === "DESK_TOKEN_INVALID") setDeskToken(null);
  });
  socket.on("state", (event: StateEvent) => {
    useLive.setState(event.state ?? NO_MATCH);
    useVenueStatus.setState({ outbox: event.outbox });
  });
  return () => {
    socket.disconnect();
  };
}
