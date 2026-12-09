import type { MetadataRoute } from "next";
import { PUBLIC_PAGES, SITE_URL } from "@/lib/navigation";
import { fetchPublicEvents } from "@/lib/server/public-events";

// Sinh /sitemap.xml lúc build: chỉ gồm trang công khai (lịch, bảng đấu, kết quả); khu nội bộ và /login không đưa vào.
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map((path) => ({ url: `${SITE_URL}${path}`, changeFrequency: "hourly", priority: 0.8 }));
}
