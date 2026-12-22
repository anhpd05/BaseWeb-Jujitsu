// competition · thông báo của giải. BE: /admin/events/:id/announcements, /admin/announcements (CMS),
// /public/events/:id/announcements (app fan). Hợp đồng: BE-Jujitsu/apps/competition/src/features/announcements/context.md.
import { competition } from "@/lib/http";
import type { AnnouncementType } from "@/types/domain";
import { storedImageUrl, toLocalDateTime, toLocalDateTimeOrNull } from "./wire";

/** Trạng thái gửi thông báo đẩy: chưa gửi, đã gửi (không gửi lại), gửi lỗi (bấm gửi lại). */
export type PushStatus = "NONE" | "SENT" | "FAILED";

export type Announcement = {
  /** ObjectId của Mongo (thông báo lưu ở competition_content_db). */
  id: string;
  eventId: string;
  type: AnnouncementType;
  title: string;
  body: string;
  /** URL, or a non-URL marker when the server has an image without preview. */
  image: string | null;
  /** VĐV, trận của giải được gắn với thông báo (không bắt buộc). */
  athleteId: number | null;
  matchId: string | null;
  isVisible: boolean;
  createdAt: string;
  pushStatus: PushStatus;
  /** Lần gửi đẩy gần nhất (giờ địa phương); null = chưa gửi. */
  pushedAt: string | null;
};

export type AnnouncementInput = {
  type: AnnouncementType;
  title: string;
  body: string;
  image: string | null;
  athleteId: number | null;
  matchId: string | null;
  isVisible: boolean;
  /** 1-based display position */ position: number;
  /** Chỉ khi tạo mới: gửi thông báo đẩy cho người theo dõi giải ngay sau khi lưu. */
  sendPush?: boolean;
};

/** Một thông báo như BE trả về cho CMS (snake_case, giờ ISO UTC). */
interface IAnnouncementResponse {
  id: string;
  event_id: number;
  type: AnnouncementType;
  title: string;
  body: string;
  image_url: string | null;
  athlete_id?: number | null;
  match_id?: number | null;
  display_order: number;
  is_visible: boolean;
  push_status: PushStatus;
  pushed_at: string | null;
  created_at: string;
}

// Đổi thông báo của BE sang kiểu Announcement của màn.
const toAnnouncement = (item: IAnnouncementResponse): Announcement => ({
  id: item.id,
  eventId: String(item.event_id),
  type: item.type,
  title: item.title,
  body: item.body,
  image: item.image_url,
  athleteId: item.athlete_id ?? null,
  matchId: item.match_id ? String(item.match_id) : null,
  isVisible: item.is_visible,
  createdAt: toLocalDateTime(item.created_at),
  pushStatus: item.push_status,
  pushedAt: toLocalDateTimeOrNull(item.pushed_at),
});

// Đổi dữ liệu form sang body của BE (ảnh blob: chưa có upload nên bỏ khỏi body, BE giữ ảnh cũ).
const toAnnouncementBody = (input: AnnouncementInput) => ({
  type: input.type,
  title: input.title,
  body: input.body,
  image_url: storedImageUrl(input.image),
  athlete_id: input.athleteId,
  match_id: input.matchId ? Number(input.matchId) : null,
  is_visible: input.isVisible,
  position: input.position,
});

/** In display order (the order the public sees them), cả thông báo đang ẩn. */
export const listAnnouncements = (eventId: string) =>
  competition.get<IAnnouncementResponse[]>(`/admin/events/${eventId}/announcements`).then((items) => items.map(toAnnouncement));

/** Đăng (id null, kèm sendPush) hoặc sửa thông báo; trả thông báo sau khi lưu (có pushStatus để báo gửi đẩy được chưa). */
export const saveAnnouncement = (eventId: string, id: string | null, input: AnnouncementInput): Promise<Announcement> =>
  (id
    ? competition.patch<IAnnouncementResponse>(`/admin/announcements/${id}`, toAnnouncementBody(input))
    : competition.post<IAnnouncementResponse>(`/admin/events/${eventId}/announcements`, { ...toAnnouncementBody(input), send_push: !!input.sendPush })
  ).then(toAnnouncement);

export const setAnnouncementVisible = (id: string, visible: boolean) => competition.patch(`/admin/announcements/${id}`, { is_visible: visible });

/** Chuyển thông báo tới vị trí mới (tính từ 1); BE đánh lại thứ tự các thông báo khác. */
export const moveAnnouncement = (id: string, position: number) => competition.patch(`/admin/announcements/${id}`, { position });

export const deleteAnnouncement = (id: string) => competition.del(`/admin/announcements/${id}`);

/** Gửi thông báo đẩy cho thông báo chưa gửi được; đã gửi rồi thì 409 ANNOUNCEMENT_ALREADY_PUSHED. */
export const pushAnnouncement = (id: string) => competition.post<IAnnouncementResponse>(`/admin/announcements/${id}/push`).then(toAnnouncement);
