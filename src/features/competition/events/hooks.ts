"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/events";
import { useWorkspace } from "./store";

export const eventKeys = { all: ["events"] as const };

export const useEvents = (enabled = true) => useQuery({ queryKey: eventKeys.all, queryFn: api.listEvents, enabled });

/**
 * The event selected in the topbar picker. Nothing picked yet (or the picked one was deleted): the live event, else the
 * first. enabled=false: không hỏi cloud (khu trọng tài chính chạy trên laptop sân).
 */
export function useCurrentEvent(enabled = true) {
  const eventId = useWorkspace((s) => s.eventId);
  const { data, ...rest } = useEvents(enabled);
  const event = data?.find((e) => e.id === eventId) ?? data?.find((e) => e.status === "LIVE") ?? data?.[0];
  return { event, eventId: event?.id ?? eventId, ...rest };
}

export const useSaveEvent = () =>
  useApiMutation((v: { id: string | null; input: api.EventInput }) => api.saveEvent(v.id, v.input), {
    success: (v) => (v.id ? "Đã lưu thay đổi giải." : "Đã tạo giải mới."),
  });

export const useSetHidden = () =>
  useApiMutation((v: { id: string; name: string; hidden: boolean }) => api.setHiddenFromPublic(v.id, v.hidden), {
    success: (v) => (v.hidden ? `Đã ẩn "${v.name}" khỏi trang công khai. Dữ liệu giải vẫn giữ nguyên.` : `Trang công khai đã hiện lại "${v.name}".`),
  });

export const useEndEvent = () =>
  useApiMutation((v: { id: string; name: string }) => api.endEvent(v.id), {
    success: (v) => `Đã kết thúc ${v.name}. Kết quả và bản chụp được giữ nguyên.`,
  });

export const useDeleteEvent = () =>
  useApiMutation((v: { id: string; name: string }) => api.deleteEvent(v.id), { success: (v) => `Đã xóa giải ${v.name}.` });

export const useExportBrackets = () =>
  useApiMutation((v: { eventId: string; categoryIds: string[] }) => api.exportBrackets(v.eventId, v.categoryIds), {
    success: (_, n) => `Đã gửi yêu cầu xuất ${n} sơ đồ ra file Excel.`,
    invalidate: [],
  });
