"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "./api";
import { useWorkspace } from "./store";

export const eventKeys = { all: ["events"] as const };

export const useEvents = () => useQuery({ queryKey: eventKeys.all, queryFn: api.listEvents });

/** The event selected in the topbar picker. Falls back to the first event if the selected one was deleted. */
export function useCurrentEvent(opts: { forClub?: boolean } = {}) {
  const eventId = useWorkspace((s) => s.eventId);
  const { data: all, ...rest } = useEvents();
  // Clubs never see events BTC hid from them.
  const data = opts.forClub ? all?.filter((e) => !e.hiddenForClb) : all;
  const event = data?.find((e) => e.id === eventId) ?? data?.[0];
  return { event, eventId: event?.id ?? eventId, ...rest };
}

export const useSaveEvent = () =>
  useApiMutation((v: { id: string | null; input: api.EventInput }) => api.saveEvent(v.id, v.input), {
    success: (v) => (v.id ? "Đã lưu thay đổi giải." : "Đã tạo giải mới. Giải được gắn hệ thống TTTC tự động."),
  });

export const useSetHidden = () =>
  useApiMutation((v: { id: string; name: string; hidden: boolean }) => api.setHiddenForClb(v.id, v.hidden), {
    success: (v) => (v.hidden ? `Đã ẩn "${v.name}" với CLB. Dữ liệu giải vẫn giữ nguyên.` : `CLB đã thấy lại "${v.name}".`),
  });

export const useEndEvent = () =>
  useApiMutation((v: { id: string; name: string }) => api.endEvent(v.id), {
    success: (v) => `Đã kết thúc ${v.name}. Kết quả và bản chụp được giữ nguyên.`,
  });

export const useDeleteEvent = () =>
  useApiMutation((v: { id: string; name: string }) => api.deleteEvent(v.id), { success: (v) => `Đã xóa giải ${v.name}.` });

export const useExportBrackets = () =>
  useApiMutation((v: { eventId: string; categoryIds: string[] }) => api.exportBrackets(v.eventId, v.categoryIds), {
    success: (_, n) => `Đã tạo file Excel ${n} sơ đồ. Bản prototype không tải file xuống được.`,
    invalidate: [],
  });
