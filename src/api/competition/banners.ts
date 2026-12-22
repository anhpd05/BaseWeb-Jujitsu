// competition · banner trang chủ app/web (Mongo competition_content_db). Hợp đồng BE:
// BE-Jujitsu/apps/competition/src/features/banners/context.md.
import { competition } from "@/lib/http";
import { toLocalDateTimeOrNull, toUtcIsoOrNull } from "./wire";

/** Một banner trên CMS; `startsAt` / `endsAt` là giờ địa phương "YYYY-MM-DDTHH:mm" hoặc null (không giới hạn). */
export type Banner = {
  id: string;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  order: number;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
};

export type BannerInput = {
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  active: boolean;
  startsAt: string | null;
  endsAt: string | null;
};

/** Một banner như BE trả cho CMS (snake_case). */
interface IBannerResponse {
  id: string;
  title: string;
  image_url: string;
  link_url: string | null;
  display_order: number;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
}

/** Link khi bấm banner mà BE nhận: https://… hoặc /giai/:id, /vdv/:id, /cua-hang, /video. */
export const BANNER_LINK = /^(?:https:\/\/\S+|\/(?:giai|vdv)\/\d+|\/cua-hang|\/video)$/;

const toBanner = (b: IBannerResponse): Banner => ({
  id: b.id,
  title: b.title,
  imageUrl: b.image_url,
  linkUrl: b.link_url,
  order: b.display_order,
  active: b.is_active,
  startsAt: toLocalDateTimeOrNull(b.starts_at),
  endsAt: toLocalDateTimeOrNull(b.ends_at),
});

const toBody = (input: BannerInput) => ({
  title: input.title,
  image_url: input.imageUrl,
  link_url: input.linkUrl,
  is_active: input.active,
  starts_at: toUtcIsoOrNull(input.startsAt),
  ends_at: toUtcIsoOrNull(input.endsAt),
});

export const listBanners = () => competition.get<IBannerResponse[]>("/admin/banners").then((rows) => rows.map(toBanner));

/** Thêm banner (xếp cuối) hoặc sửa banner có sẵn. */
export const saveBanner = (id: string | null, input: BannerInput) => (id ? competition.patch(`/admin/banners/${id}`, toBody(input)) : competition.post("/admin/banners", toBody(input)));

/** Bật / tắt hiện banner. */
export const setBannerActive = (id: string, active: boolean) => competition.patch(`/admin/banners/${id}`, { is_active: active });

/** Chuyển banner tới vị trí `position` (tính từ 1); BE đánh lại thứ tự các banner khác. */
export const moveBanner = (id: string, position: number) => competition.patch(`/admin/banners/${id}`, { position });

export const deleteBanner = (id: string) => competition.del(`/admin/banners/${id}`);
