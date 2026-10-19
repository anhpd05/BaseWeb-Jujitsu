"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import * as api from "./api";

export const usePublicEvent = (eventId: string | null) => useQuery({ queryKey: ["public", "event", eventId], queryFn: () => api.getPublicEvent(eventId!), enabled: !!eventId });
export const usePublicResults = (eventId: string | null) => useQuery({ queryKey: ["public", "results", eventId], queryFn: () => api.getPublicResults(eventId!), enabled: !!eventId });

/** Seconds since the page opened, paused while the tab is hidden. Every 5th second the live data is refetched. */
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
    if (tick > 0 && tick % 5 === 0) qc.invalidateQueries();
  }, [tick, qc]);
  return tick;
}
