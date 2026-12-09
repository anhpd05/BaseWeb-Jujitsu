"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, useSyncExternalStore } from "react";
import type { MatchDTO, ResultInput } from "@/api/competition/matches";
import { useApiMutation } from "@/lib/query";
import { getDeskToken, subscribeDeskToken, VENUE_MODE } from "@/lib/venue-mode";
import * as venue from "@/api/scoring/venue";
import { mainRemaining, mmss, STATUS_LABEL, tally, type LiveState } from "./model";
import { connectVenue, type VenueRole } from "./socket";
import { useLive } from "./store";

// Venue chạy trên chính laptop (localhost): gọi kể cả khi trình duyệt báo mất mạng, không để TanStack tạm dừng query.
const ALWAYS = "always" as const;

/** Token phiên bàn của tab (sessionStorage); server render và lần hydrate đầu là null. */
export const useDeskToken = () => useSyncExternalStore(subscribeDeskToken, getDeskToken, () => null);

/** Chế độ venue: nối socket với vai role (bàn cần token bàn) và nhận trạng thái trận vào useLive. Không bật venue thì thôi. */
export function useVenueSocket(role: VenueRole) {
  const token = useDeskToken();
  useEffect(() => {
    if (!VENUE_MODE || (role === "desk" && !token)) return;
    return connectVenue(role, token);
  }, [role, token]);
}

/** Giải và ngày của gói ngày laptop đang giữ (chế độ venue). */
export const useVenueContext = () =>
  useQuery({ queryKey: ["venue", "context"], queryFn: venue.getVenueContext, networkMode: ALWAYS, enabled: VENUE_MODE });

/** Re-render about 4× a second while any clock is running (the clocks themselves are timestamp based). */
export function useNow(active = true) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [active]);
  return now;
}

/**
 * Returns the match on the mat. Chế độ venue: id lấy từ snapshot socket. Backend giả: adopts the match currently
 * fighting on the mat on first use.
 */
export function useLiveMatch() {
  const matchId = useLive((s) => s.matchId);
  const adopt = useLive((s) => s.adopt);
  const { data: current } = useQuery({
    queryKey: ["venue", "current"],
    queryFn: venue.getCurrentMatchId,
    enabled: !matchId && !VENUE_MODE,
    staleTime: Infinity,
  });
  const id = matchId ?? current ?? null;
  const { data: match } = useQuery({
    queryKey: ["venue", "match", id],
    queryFn: () => venue.getVenueMatch(id!),
    enabled: !!id,
    networkMode: ALWAYS,
  });
  useEffect(() => {
    if (!matchId && current && match) adopt(current, match.bout);
  }, [matchId, current, match, adopt]);
  return match;
}

/** Everything the console, displays and tablets show about the running match, derived from the live state. */
export function useLiveCore() {
  const l = useLive();
  const match = useLiveMatch();
  const now = useNow(l.status === "RUNNING" || l.brk.on || !!l.td.t0 || l.med.red.on || l.med.blue.on);
  return { l, ...deriveCore(l, match, now) };
}

export function deriveCore(l: LiveState, m: MatchDTO | undefined, now: number) {
  const rem = mainRemaining(l, now);
  const low = rem <= 30 && l.status === "RUNNING";
  return {
    now,
    match: m,
    red: m?.red ?? {
      name: "—",
      unit: "",
      unitShort: "",
      unitId: null,
      year: "",
      known: false,
      state: "" as const,
    },
    blue: m?.blue ?? {
      name: "—",
      unit: "",
      unitShort: "",
      unitId: null,
      year: "",
      known: false,
      state: "" as const,
    },
    category: m?.categoryName ?? "—",
    bout: m ? `#${m.bout}` : "",
    slot: m?.slotName ?? "",
    roundLabel: l.ot ? "Hiệp phụ (OT)" : `Hiệp ${l.round}`,
    remaining: rem,
    clock: mmss(rem),
    statusLabel: STATUS_LABEL[l.status],
    low,
    ...tally(l),
  };
}

/** The head judge takes a match onto the mat (venue → writer → S1a match.start). Caller keeps one openId per attempt. */
export const useLiveStart = () =>
  useApiMutation((v: { matchId: string; openId: string }) => venue.openMatch(v.matchId, v.openId), {
    invalidate: [["matches"], ["venue"]],
    networkMode: ALWAYS,
  });

export const useMatCards = (eventId: string, day: number) =>
  useQuery({
    queryKey: ["venue", "mats", eventId, day],
    queryFn: () => venue.listMatCards(eventId, day),
    enabled: !!eventId,
    networkMode: ALWAYS,
  });

/**
 * Closes the match with its official result (writer → E1 match.finished → competition advances the bracket) and
 * opens the next match of the mat. Resolves with that next match (or null) so the caller can load it onto the clock.
 */
export const useEndMatch = () =>
  useApiMutation(async (v: { matchId: string; input: ResultInput }) => (await venue.finishMatch(v.matchId, v.input)).next, {
    success: (_, next) => (next ? `Đã kết thúc trận. Chuyển sang trận #${next.bout}.` : "Đã kết thúc trận. Hết hàng đợi."),
    networkMode: ALWAYS,
  });

export const useNextInQueue = (matchId: string | null) =>
  useQuery({
    queryKey: ["venue", "next", matchId],
    queryFn: () => venue.getNextInQueue(matchId!),
    enabled: !!matchId,
    networkMode: ALWAYS,
  });
