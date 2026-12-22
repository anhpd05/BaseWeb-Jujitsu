// competition · nội dung (competition_content_db): video gắn tuỳ chọn với giải / trận / VĐV. Video phát bằng player
// YouTube nhúng, không đi qua hệ thống. Hợp đồng BE: BE-Jujitsu/apps/competition/src/features/videos/context.md.
import { competition } from "@/lib/http";
import { toLocalDateTime } from "./wire";

/** `eventId` / `athleteId` / `matchId`: optional links to the tournament data. */
export type Video = {
  id: string;
  title: string;
  cat: string;
  active: boolean;
  featured: boolean;
  order: number;
  publish: string;
  created: string;
  views: number;
  url: string;
  eventId: string | null;
  athleteId: number | null;
  matchId: string | null;
};

export type VideoInput = {
  url: string;
  title: string;
  cat: string;
  order: number;
  featured: boolean;
  active: boolean;
  eventId: string | null;
  athleteId: number | null;
  matchId: string | null;
};

/** Video như danh sách hiện: kèm nhãn trận được gắn "#12 · Nam 62kg" (null khi không gắn hoặc trận đã bị xóa). */
export type VideoDTO = Video & { matchLabel: string | null };

/** Một video như BE trả (snake_case). */
interface IVideoResponse {
  id: string;
  title: string;
  url: string;
  category: string;
  display_order: number;
  is_featured: boolean;
  is_active: boolean;
  view_count: number;
  event_id: number | null;
  athlete_id: number | null;
  match_id: string | null;
  match_label?: string | null;
  created_at: string;
}

const YOUTUBE = /^https:\/\/(www\.)?youtube\.com\/watch\?v=|^https:\/\/youtu\.be\//;
export const isYoutubeUrl = (u: string) => YOUTUBE.test(u);

// Đổi video BE sang kiểu của màn; ngày xuất bản = ngày đăng (BE chưa có hẹn giờ xuất bản).
const toVideo = (v: IVideoResponse): VideoDTO => ({
  id: v.id,
  title: v.title,
  cat: v.category,
  active: v.is_active,
  featured: v.is_featured,
  order: v.display_order,
  publish: toLocalDateTime(v.created_at),
  created: toLocalDateTime(v.created_at),
  views: v.view_count,
  url: v.url,
  eventId: v.event_id === null ? null : String(v.event_id),
  athleteId: v.athlete_id,
  matchId: v.match_id,
  matchLabel: v.match_label ?? null,
});

export const listVideos = () => competition.get<IVideoResponse[]>("/admin/videos").then((rows) => rows.map(toVideo));

/** Tên video và kênh lấy từ YouTube oEmbed (không có thời lượng, lượt xem). */
export const fetchVideoMetadata = (url: string) =>
  competition.get<{ title: string; channel: string; thumbnail_url: string | null }>("/admin/videos/metadata", { url }).then((m) => ({ title: m.title, channel: m.channel, thumbnailUrl: m.thumbnail_url }));

// Thân gửi BE của form video.
const toBody = (input: VideoInput) => ({
  url: input.url,
  title: input.title,
  category: input.cat,
  display_order: input.order,
  is_featured: input.featured,
  is_active: input.active,
  event_id: input.eventId ? Number(input.eventId) : null,
  athlete_id: input.athleteId,
  match_id: input.matchId ? Number(input.matchId) : null,
});

export const saveVideo = (id: string | null, input: VideoInput) => (id ? competition.patch(`/admin/videos/${id}`, toBody(input)) : competition.post("/admin/videos", toBody(input)));

export const deleteVideo = (id: string) => competition.del(`/admin/videos/${id}`);
