// scoring · venue — the laptop at the mat (or the VPS for demos) (scoring-venue + redis-venue), reached over the mat LAN, not the Internet
// (báo cáo kiến trúc, mục 2.5). The head-judge console works against it so scoring never stops when the hall's
// Internet drops: the laptop holds the day package, opens matches "tạm" and forwards S1 / scoring operations to
// scoring·writer over kênh V when it can; the writer publishes E1 match.finished to competition.
import { venueClient } from "@/lib/http";
import { setDeskToken } from "@/lib/venue-mode";
import type { MatchDTO, ResultInput, Side } from "@/api/competition/matches";

/** One mat of the day as the "choose a mat" screen shows it. */
export type MatCard = {
  slotId: string;
  name: string;
  /** "08:00 – 12:30" */
  timeRange: string;
  total: number;
  done: number;
  waiting: number;
  /** A match is being scored right now. */
  live: boolean;
  /** The match being scored, or the next one to score; null when the queue is finished. */
  next: {
    id: string;
    bout: number | null;
    category: string;
    round: string;
    red: Side;
    blue: Side;
    walkover: boolean;
  } | null;
  /** Planned load for the timeline band. */
  timeline: {
    name: string;
    start: number;
    count: number;
    pace: number;
    started: number;
  };
};

/** Mats of a competition day with their queue progress (from the day package). */
export const listMatCards = (eventId: string, day: number) => venueClient.get<MatCard[]>("/mats", { eventId, day });

/** The match currently being run on the operator's mat. */
export const getCurrentMatchId = () => venueClient.get<string | null>("/mats/current");

/** One match of the day package. */
export const getVenueMatch = (id: string) => venueClient.get<MatchDTO>(`/matches/${id}`);

/** Next scheduled match in the same mat queue, or null when the queue is finished. */
export const getNextInQueue = (id: string) => venueClient.get<MatchDTO | null>(`/matches/${id}/next`);

/**
 * The head judge takes a match onto the mat. `openId` identifies this opening: re-sending it after a timeout is safe
 * (S1a is idempotent per openId), so the laptop can retry while offline ("mở tạm, báo sau").
 */
export const openMatch = (id: string, openId: string) => venueClient.post(`/matches/${id}/open`, { openId });

/** Closes the match with its official result (writer → E1 match.finished) and opens the next match of the mat, if any. */
export const finishMatch = (id: string, result: ResultInput) => venueClient.post<{ next: MatchDTO | null }>(`/matches/${id}/finish`, result);

/** Stable id for one opening of a match. */
export const newOpenId = () => `open-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

/** Head-judge desk login with the laptop's desk code; the token goes in `x-desk-token` (venueClient adds it). */
export const deskLogin = (code: string) => venueClient.post<{ token: string }>("/desk/login", { code });

/** "Rời bàn": venue thu hồi token, rồi xoá token ở trình duyệt (venue không trả lời vẫn xoá); mọi tab cùng thoát. */
/** Bàn tạo PIN 6 số (một lần, 5 phút) cho một máy giám định mới; chưa mở trận → 409 NO_MATCH_OPEN. */
export const createPin = () => venueClient.post<{ pin: string; judgeId: string }>("/pins");

export async function leaveDesk() {
  await venueClient.post("/desk/logout").catch(() => undefined);
  setDeskToken(null);
}

/** One competition day of the schedule the venue holds (day tabs on the "choose a mat" screen). */
export type VenueDay = { day: number; date: string };
/** The event the venue holds and its published days; null until the desk picks an event. */
export type VenueContext = { eventId: string; eventName: string; publishedAt: string | null; days: VenueDay[] };
export const getVenueContext = () => venueClient.get<VenueContext | null>("/context");

/** The desk picks the event ("Tải lịch"): the venue pulls every published day from the writer. */
export const switchEvent = (eventId: string) => venueClient.post<VenueContext>("/event", { eventId: Number(eventId) });

/** "Rời sàn": drop the opened match (no approved round yet) so the desk can score another mat; the venue aborts it upstream. */
export const leaveMatch = (id: string) => venueClient.post<{ matchId: number }>(`/matches/${id}/leave`);

/**
 * Commands queued for the cloud writer (badge on the desk). `error`: the 4xx that stopped the queue. `warning`: a command
 * the venue dropped without stopping the queue (rời trận the cloud ignored because another opening holds the match).
 */
export type OutboxStatus = { pending: number; error: string | null; warning: string | null };
/** Bàn bấm "Gửi lại" khi hàng bị dừng: venue bỏ lỗi và gửi lại lệnh đầu hàng ngay. */
export const retryOutbox = () => venueClient.post<OutboxStatus>("/outbox/retry");
/** Bàn bấm "Đã xem" cảnh báo lệnh venue đã bỏ: venue xóa cảnh báo. */
export const clearOutboxWarning = () => venueClient.post<OutboxStatus>("/outbox/warning/clear");
