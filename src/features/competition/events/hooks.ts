"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/events";
import { useWorkspace } from "./store";

export const eventKeys = { all: ["events"] as const };

export const useEvents = (enabled = true) => useQuery({ queryKey: eventKeys.all, queryFn: api.listEvents, enabled });

/**
 * Giải đang làm việc: ưu tiên giải đã chọn nếu còn tồn tại, sau đó giải đang đấu hoặc giải đầu tiên.
 * Chưa có giải xác nhận từ danh sách thì trả mã rỗng; `enabled=false` không tải dữ liệu từ máy chủ.
 */
export function useCurrentEvent(enabled = true) {
  const eventId = useWorkspace((s) => s.eventId);
  const { data, ...rest } = useEvents(enabled);
  const event = data?.find((e) => e.id === eventId) ?? data?.find((e) => e.status === "LIVE") ?? data?.[0];
  return { event, eventId: event?.id ?? "", ...rest };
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
  useApiMutation((v: { eventId: string; categories: { id: string; name: string }[] }) => api.exportBrackets(v.eventId, v.categories), {
    success: (_, n) => (n ? `Đã xuất ${n} sơ đồ ra file Excel.` : "Các nội dung đã chọn không còn sơ đồ để xuất."),
    invalidate: [],
  });
