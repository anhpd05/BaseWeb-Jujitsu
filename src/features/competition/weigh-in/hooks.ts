"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useApiMutation } from "@/lib/query";
import { useToast } from "@/store/toast";
import * as api from "@/api/competition/weigh-in";

export const weighKeys = { days: (eventId: string) => ["weigh", "days", eventId] as const, day: (eventId: string, day: number) => ["weigh", "day", eventId, day] as const };

// Danh sách ngày cân chỉ tải khi đã có mã giải.
export const useWeighDays = (eventId: string) => useQuery({ queryKey: weighKeys.days(eventId), queryFn: () => api.listWeighDays(eventId), enabled: !!eventId });

export const useWeighDay = (eventId: string, day: number) => useQuery({ queryKey: weighKeys.day(eventId, day), queryFn: () => api.getWeighDay(eventId, day), enabled: !!eventId });

/**
 * Local edits of weigh rows with autosave: changes show immediately, and are sent 700 ms after the last edit.
 * `entry(regId, server)` returns the row as the operator sees it.
 */
export function useWeighAutosave(eventId: string, day: number) {
  const qc = useQueryClient();
  const toast = useToast();
  const [edits, setEdits] = useState<Record<number, Partial<api.WeighEntry>>>({});
  const [saving, setSaving] = useState(false);
  const pending = useRef<Record<number, Partial<api.WeighEntry>>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flush = async () => {
    const batch = pending.current;
    pending.current = {};
    // Lỗi lưu (vd. dòng vừa bị chốt) vẫn phải tắt "Đang lưu…", nếu không nút Chốt cân bị khóa mãi.
    try {
      await api.saveWeighEntries(eventId, day, batch);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Không lưu được số cân.", "err");
    } finally {
      await qc.invalidateQueries({ queryKey: ["weigh"] });
      setEdits((e) => {
        const n = { ...e };
        Object.keys(batch).forEach((k) => delete n[+k]);
        return n;
      });
      setSaving(false);
    }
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

// Chốt số cân theo ngày và thông báo nếu vẫn còn trận cần cân tiếp.
export const useCommitWeighDay = () =>
  useApiMutation((v: { eventId: string; day: number }) => api.commitWeighDay(v.eventId, v.day), {
    success: ({ day }, held) => (held ? `Đã chốt một phần — ${held} trận còn chờ cân tiếp.` : `Đã chốt cân ngày ${day}. Kết quả xử thắng đã được cập nhật.`),
  });
