import type { MetadataRoute } from "next";
import { PUBLIC_PAGES, SITE_URL } from "@/lib/navigation";
import { fetchPublicEvents } from "@/lib/server/public-events";

// Sinh /sitemap.xml: các trang công khai (lịch, bảng đấu, kết quả) và trang từng giải đang công khai; trang chủ "/" chỉ
// chuyển hướng sang /lich-thi-dau nên không đưa vào, khu nội bộ và /login cũng vậy. Không gọi được BE thì chỉ thiếu phần
// trang giải.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const events = await fetchPublicEvents();
  return [
    ...PUBLIC_PAGES.map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: "hourly" as const, priority: 0.8 })),
    ...events.map((e) => ({ url: `${SITE_URL}/giai/${e.id}`, changeFrequency: "daily" as const, priority: 0.6 })),
  ];
}
