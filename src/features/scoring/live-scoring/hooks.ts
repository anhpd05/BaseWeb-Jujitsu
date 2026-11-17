"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { MatchDTO, ResultInput } from "@/api/competition/matches";
import { useApiMutation } from "@/lib/query";
import * as venue from "@/api/scoring/venue";
import { mainRemaining, mmss, STATUS_LABEL, tally, type LiveState } from "./model";
import { useLive } from "./store";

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

/** Adopts the match currently fighting on the mat (from the venue laptop) on first use, then returns it. */
export function useLiveMatch() {
  const matchId = useLive((s) => s.matchId);
  const adopt = useLive((s) => s.adopt);
  const { data: current } = useQuery({
    queryKey: ["venue", "current"],
    queryFn: venue.getCurrentMatchId,
    enabled: !matchId,
    staleTime: Infinity,
  });
  const id = matchId ?? current ?? null;
  const { data: match } = useQuery({
    queryKey: ["venue", "match", id],
    queryFn: () => venue.getVenueMatch(id!),
    enabled: !!id,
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
    roundShort: l.ot ? "OT" : `R${l.round}`,
    remaining: rem,
    clock: mmss(rem),
    statusLabel: STATUS_LABEL[l.status],
    low,
    lowCls: low ? "low" : "",
    ...tally(l),
  };
}

/** The head judge takes a match onto the mat (venue → writer → S1a match.start). Same openId on retry. */
export const useLiveStart = () =>
  useApiMutation((v: { matchId: string; bout: number | null }) => venue.openMatch(v.matchId, venue.newOpenId()), { invalidate: [["matches"], ["venue"]] });

export const useMatCards = (eventId: string, day: number) =>
  useQuery({
    queryKey: ["venue", "mats", eventId, day],
    queryFn: () => venue.listMatCards(eventId, day),
  });

/**
 * Closes the match with its official result (writer → E1 match.finished → competition advances the bracket) and
 * opens the next match of the mat. Resolves with that next match (or null) so the caller can load it onto the clock.
 */
export const useEndMatch = () =>
  useApiMutation(async (v: { matchId: string; input: ResultInput }) => (await venue.finishMatch(v.matchId, v.input)).next, {
    success: (_, next) => (next ? `Đã kết thúc trận. Chuyển sang trận #${next.bout}.` : "Đã kết thúc trận. Hết hàng đợi."),
  });

export const useNextInQueue = (matchId: string | null) =>
  useQuery({
    queryKey: ["venue", "next", matchId],
    queryFn: () => venue.getNextInQueue(matchId!),
    enabled: !!matchId,
  });
