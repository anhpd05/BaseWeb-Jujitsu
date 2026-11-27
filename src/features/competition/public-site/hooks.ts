"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import * as api from "@/api/competition/public";

export const usePublicEvent = (eventId: string | null) =>
  useQuery({
    queryKey: ["public", "event", eventId],
    queryFn: () => api.getPublicEvent(eventId!),
    enabled: !!eventId,
  });
export const usePublicEvents = () => useQuery({ queryKey: ["public", "events"], queryFn: api.listPublicEvents });
/** The event a public page shows: the one named by ?eventId, or the first public event when the link has none. */
export function useResolvedPublicEvent(eventId: string | null) {
  const { data: events } = usePublicEvents();
  const { data: found } = usePublicEvent(eventId);
  const isDefault = !eventId;
  return {
    events: events ?? [],
    isDefault,
    event: isDefault ? events?.[0] : (found ?? undefined),
    /** ?eventId names an unknown or hidden event. */
    notFound: !isDefault && found === null,
    /** No eventId in the link and no public event at all. */
    noEvent: isDefault && events !== undefined && events.length === 0,
  };
}
export const usePublicSchedule = (eventId: string) =>
  useQuery({
    queryKey: ["public", "schedule", eventId],
    queryFn: () => api.getPublicSchedule(eventId),
    enabled: !!eventId,
  });
export const usePublicMatches = (eventId: string) =>
  useQuery({
    queryKey: ["public", "matches", eventId],
    queryFn: () => api.listPublicMatches(eventId),
    enabled: !!eventId,
  });
export const usePublicCategories = (eventId: string) =>
  useQuery({
    queryKey: ["public", "categories", eventId],
    queryFn: () => api.listPublicCategories(eventId),
    enabled: !!eventId,
  });
export const usePublicBracket = (categoryId: string) =>
  useQuery({
    queryKey: ["public", "bracket", categoryId],
    queryFn: () => api.getPublicBracket(categoryId),
    enabled: !!categoryId,
  });
export const usePublicResults = (eventId: string | null) =>
  useQuery({
    queryKey: ["public", "results", eventId],
    queryFn: () => api.getPublicResults(eventId!),
    enabled: !!eventId,
  });

/** Seconds since the page opened, paused while the tab is hidden. Every 5th second the public data is refetched
 * (nginx caches these GETs 5 s, so polling faster would only hit the cache). */
export function usePublicTick() {
  const qc = useQueryClient();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      if (document.hidden) return;
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (tick > 0 && tick % 5 === 0) qc.invalidateQueries({ queryKey: ["public"] });
  }, [tick, qc]);
  return tick;
}
