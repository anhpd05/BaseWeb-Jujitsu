"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "./api";

export const announcementKeys = { byEvent: (eventId: string) => ["announcements", eventId] as const };

export const useAnnouncements = (eventId: string) => useQuery({ queryKey: announcementKeys.byEvent(eventId), queryFn: () => api.listAnnouncements(eventId) });

export const useSaveAnnouncement = () =>
  useApiMutation((v: { eventId: string; id: number | null; input: api.AnnouncementInput }) => api.saveAnnouncement(v.eventId, v.id, v.input), {
    success: (v) => (v.id ? "Đã lưu thông báo." : "Đã đăng thông báo."),
  });

export const useSetAnnouncementVisible = () =>
  useApiMutation((v: { id: number; visible: boolean }) => api.setAnnouncementVisible(v.id, v.visible), {
    success: (v) => (v.visible ? "Thông báo đã hiển thị với CLB." : "Đã ẩn — CLB không còn thấy thông báo này."),
  });

export const useMoveAnnouncement = () =>
  useApiMutation((v: { eventId: string; id: number; dir: -1 | 1 }) => api.moveAnnouncement(v.eventId, v.id, v.dir), { success: () => "Đã cập nhật thứ tự hiển thị." });

export const useDeleteAnnouncement = () => useApiMutation((id: number) => api.deleteAnnouncement(id), { success: () => "Đã xóa thông báo." });
