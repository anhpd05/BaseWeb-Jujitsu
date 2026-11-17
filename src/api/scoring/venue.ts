// scoring · venue — the laptop at the mat (scoring-venue + redis-venue), reached over the mat LAN, not the Internet
// (báo cáo kiến trúc, mục 2.5). The head-judge console works against it so scoring never stops when the hall's
// Internet drops: the laptop holds the day package, opens matches "tạm" and forwards S1 / scoring operations to
// scoring·writer over kênh V when it can; the writer publishes E1 match.finished to competition.
import { venueClient } from "@/api/gateway";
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
