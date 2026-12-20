import type { BadgeTone } from "@/components/ui";
import type { Banner } from "@/api/competition/banners";

/** Fan có thấy banner lúc `now` không, theo đúng luật của GET /public/banners (bật, đã tới bắt đầu, chưa tới kết thúc). */
export function bannerState(b: Banner, now: Date): { label: string; tone: BadgeTone; live: boolean } {
  if (!b.active) return { label: "Đã tắt", tone: "neutral", live: false };
  if (b.startsAt && new Date(b.startsAt) > now) return { label: "Chưa tới giờ", tone: "pending", live: false };
  if (b.endsAt && new Date(b.endsAt) <= now) return { label: "Hết hạn", tone: "neutral", live: false };
  return { label: "Đang hiện", tone: "ok", live: true };
}
