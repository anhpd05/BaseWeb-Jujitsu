"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/weigh-in";

export const weighKeys = { days: (eventId: string) => ["weigh", "days", eventId] as const, day: (day: number) => ["weigh", "day", day] as const };

export const useWeighDays = (eventId: string) => useQuery({ queryKey: weighKeys.days(eventId), queryFn: () => api.listWeighDays(eventId) });

export const useWeighDay = (day: number) => useQuery({ queryKey: weighKeys.day(day), queryFn: () => api.getWeighDay(day) });

/**
 * Local edits of weigh rows with autosave: changes show immediately, and are sent 700 ms after the last edit.
 * `entry(regId, server)` returns the row as the operator sees it.
 */
export function useWeighAutosave(day: number) {
  const qc = useQueryClient();
  const [edits, setEdits] = useState<Record<number, Partial<api.WeighEntry>>>({});
  const [saving, setSaving] = useState(false);
  const pending = useRef<Record<number, Partial<api.WeighEntry>>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flush = async () => {
    const batch = pending.current;
    pending.current = {};
    await api.saveWeighEntries(day, batch);
    await qc.invalidateQueries({ queryKey: ["weigh"] });
    setEdits((e) => {
      const n = { ...e };
      Object.keys(batch).forEach((k) => delete n[+k]);
      return n;
    });
    setSaving(false);
  };

  return {
    saving,
    entry: (regId: number, server: api.WeighEntry): api.WeighEntry => ({ ...server, ...edits[regId] }),
    set(regId: number, patch: Partial<api.WeighEntry>) {
      setEdits((e) => ({ ...e, [regId]: { ...e[regId], ...patch } }));
      pending.current[regId] = { ...pending.current[regId], ...patch };
      setSaving(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, 700);
    },
  };
}

export const useCommitWeighDay = () =>
  useApiMutation((day: number) => api.commitWeighDay(day), {
    success: (day, held) => (held ? `Đã chốt một phần — ${held} trận còn chờ cân tiếp.` : `Đã chốt cân ngày ${day}. Kết quả WO đã ghi vào trận/sơ đồ.`),
  });
