// competition · lịch thi đấu: bảng xếp sàn (nháp, có version) và lịch chính thức đã công bố.
import { competition } from "@/api/gateway";

/** One mat on one competition day, with its ordered match queue (match ids). */
export type BoardSlot = {
  slotId: string;
  name: string;
  day: number;
  startTime: string;
  matchMin: number;
  restMin: number;
  delayMinutes: number;
  maxMatches: number;
  queue: string[];
};

export type Board = {
  days: { day: number; date: string }[];
  slots: BoardSlot[];
};

export type ScheduleState = Board & { publishedAt: string | null };

export type PublishResult = {
  ok: boolean;
  written: number;
  renumbered: number;
};

/** The mat board as last saved. */
export const getSchedule = (eventId: string) => competition.get<ScheduleState>(`/events/${eventId}/schedule`);

/** Saves the draft board (spectators don't see it until published). */
export const saveSchedule = (eventId: string, board: Board) => competition.put(`/events/${eventId}/schedule`, board);

/** Saves the board, renumbers bouts in mat order and publishes the day or the whole event in one transaction. */
export const publishSchedule = (eventId: string, board: Board, scope: "day" | "all", day: number) =>
  competition.post<PublishResult>(`/events/${eventId}/schedule/publish`, {
    board,
    scope,
    day,
  });
