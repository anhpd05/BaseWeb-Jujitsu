"use client";

import { useQuery } from "@tanstack/react-query";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/announcements";

export const announcementKeys = { byEvent: (eventId: string) => ["announcements", eventId] as const };

// Thông báo của giải đang chọn theo thứ tự hiển thị (cả thông báo ẩn); chưa chọn giải thì không gọi.
export const useAnnouncements = (eventId: string) =>
  useQuery({ queryKey: announcementKeys.byEvent(eventId), queryFn: () => api.listAnnouncements(eventId), enabled: eventId !== "" });

// Câu báo sau khi lưu: tạo mới có chọn gửi đẩy thì nói rõ đã gửi hay gửi lỗi.
function savedMessage(id: string | null, saved: api.Announcement, sendPush?: boolean) {
  if (id) return "Đã lưu thông báo.";
  if (!sendPush) return "Đã đăng thông báo.";
  return saved.pushStatus === "SENT" ? "Đã đăng và gửi thông báo đẩy." : "Đã đăng thông báo, nhưng gửi thông báo đẩy lỗi. Bấm Gửi lại.";
}

// Đăng hoặc sửa thông báo; tạo mới có thể kèm gửi thông báo đẩy.
export const useSaveAnnouncement = () =>
  useApiMutation((v: { eventId: string; id: string | null; input: api.AnnouncementInput }) => api.saveAnnouncement(v.eventId, v.id, v.input), {
    success: (v, saved) => savedMessage(v.id, saved, v.input.sendPush),
  });

// Ẩn/hiện thông báo với fan.
export const useSetAnnouncementVisible = () =>
  useApiMutation((v: { id: string; visible: boolean }) => api.setAnnouncementVisible(v.id, v.visible), {
    success: (v) => (v.visible ? "Thông báo đã công khai." : "Đã ẩn — thông báo không còn công khai."),
  });

// Chuyển thông báo tới vị trí mới (tính từ 1).
export const useMoveAnnouncement = () =>
  useApiMutation((v: { eventId: string; id: string; position: number }) => api.moveAnnouncement(v.id, v.position), { success: () => "Đã cập nhật thứ tự hiển thị." });

// Xóa thông báo.
export const useDeleteAnnouncement = () => useApiMutation((id: string) => api.deleteAnnouncement(id), { success: () => "Đã xóa thông báo." });

// Gửi (lại) thông báo đẩy cho một thông báo chưa gửi được.
export const usePushAnnouncement = () =>
  useApiMutation((id: string) => api.pushAnnouncement(id), {
    success: (_id, saved) => (saved.pushStatus === "SENT" ? "Đã gửi thông báo đẩy." : "Gửi thông báo đẩy vẫn lỗi, thử lại sau."),
  });
