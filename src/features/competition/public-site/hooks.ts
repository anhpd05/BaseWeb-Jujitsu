"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import * as api from "@/api/competition/public";
import type { PublicEvent } from "@/api/competition/public";
import type { EventSummary } from "@/api/competition/events";

export const usePublicEvent = (eventId: string | null) =>
  useQuery({
    queryKey: ["public", "event", eventId],
    queryFn: () => api.getPublicEvent(eventId!),
    enabled: !!eventId,
  });
export const usePublicEvents = () => useQuery({ queryKey: ["public", "events"], queryFn: api.listPublicEvents });
/** What a public page shows for its link, plus the states that replace the page body. */
export interface ResolvedPublicEvent {
  events: EventSummary[];
  isDefault: boolean;
  event: PublicEvent | EventSummary | undefined;
  /** ?eventId names an unknown or hidden event. */
  notFound: boolean;
  /** No eventId in the link and no public event at all. */
  noEvent: boolean;
  /** The event (or the event list) could not be loaded. */
  loadFailed: boolean;
  retry: () => void;
}
/** The event a public page shows: the one named by ?eventId, or the first public event when the link has none. */
export function useResolvedPublicEvent(eventId: string | null): ResolvedPublicEvent {
  const eventsQuery = usePublicEvents();
  const foundQuery = usePublicEvent(eventId);
  const events = eventsQuery.data;
  const found = foundQuery.data;
  const isDefault = !eventId;
  return {
    events: events ?? [],
    isDefault,
    event: isDefault ? events?.[0] : (found ?? undefined),
    notFound: !isDefault && found === null,
    noEvent: isDefault && events !== undefined && events.length === 0,
    loadFailed: isDefault ? eventsQuery.isError : foundQuery.isError,
    retry: () => void (isDefault ? eventsQuery.refetch() : foundQuery.refetch()),
  };
}
// Lịch công khai của giải (cây ngày → sàn → trận); tự làm mới 5 giây khi tab đang hiện, lỗi nhịp sau thì giữ dữ liệu cũ.
export const usePublicSchedule = (eventId: string) =>
  useQuery({
    queryKey: ["public", "schedule", eventId],
    queryFn: () => api.getPublicSchedule(eventId),
    enabled: !!eventId,
    refetchInterval: 5000,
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
    if (tick === 0 || tick % 5 !== 0) return;
    // Bỏ qua query lỗi chưa có dữ liệu: làm mới đưa nó về "đang tải", che mất thông báo lỗi và nút Thử lại.
    qc.invalidateQueries({ queryKey: ["public"], predicate: (q) => q.state.status !== "error" || q.state.data !== undefined });
  }, [tick, qc]);
  return tick;
}
