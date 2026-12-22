// competition · nội dung CMS hiện cho khán giả của một giải: thông báo và video. Trang /giai/[eventId] đọc ở server
// (src/lib/server/public-events.ts). Hợp đồng: BE-Jujitsu/Docs/api-competition.md mục 4.10, 5.4.
import { toVietnamDateTime } from "@/lib/format";
import type { AnnouncementType } from "@/types/domain";

export type PublicAnnouncement = {
  id: string;
  type: AnnouncementType;
  title: string;
  body: string;
  imageUrl: string | null;
  /** Giờ Việt Nam "YYYY-MM-DDTHH:mm". */
  createdAt: string;
};

export type PublicVideo = {
  id: string;
  title: string;
  category: string;
  youtubeId: string;
  thumbnailUrl: string | null;
  /** Trận được gắn, vd. "#12 · Fighting Nam 62kg". */
  matchLabel: string | null;
};

export interface IPublicAnnouncementResponse {
  id: string;
  type: AnnouncementType;
  title: string;
  body: string;
  image_url: string | null;
  created_at: string;
}

export interface IPublicVideoResponse {
  id: string;
  title: string;
  category: string;
  youtube_id: string | null;
  thumbnail_url: string | null;
  match_label?: string | null;
}

export const toPublicAnnouncement = (a: IPublicAnnouncementResponse): PublicAnnouncement => ({
  id: a.id,
  type: a.type,
  title: a.title,
  body: a.body,
  imageUrl: a.image_url,
  createdAt: toVietnamDateTime(a.created_at),
});

/** Bỏ video mà BE không đọc được id YouTube: không phát được thì không hiện. */
export const toPublicVideos = (items: IPublicVideoResponse[]): PublicVideo[] =>
  items.flatMap((v) =>
    v.youtube_id
      ? [{ id: v.id, title: v.title, category: v.category, youtubeId: v.youtube_id, thumbnailUrl: v.thumbnail_url, matchLabel: v.match_label ?? null }]
      : [],
  );
