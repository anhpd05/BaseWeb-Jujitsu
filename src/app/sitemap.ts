import type { MetadataRoute } from "next";
import { PUBLIC_PAGES, SITE_URL } from "@/lib/navigation";
import { fetchPublicEvents } from "@/lib/server/public-events";

// Sinh /sitemap.xml: trang chủ, các trang công khai (lịch, bảng đấu, kết quả) và trang từng giải đang công khai;
// khu nội bộ và /login không đưa vào. Không gọi được BE thì chỉ thiếu phần trang giải.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await fetchPublicEvents();
  return [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    ...PUBLIC_PAGES.map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: "hourly" as const, priority: 0.8 })),
    ...events.map((e) => ({ url: `${SITE_URL}/giai/${e.id}`, changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
