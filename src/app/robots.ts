import type { MetadataRoute } from "next";
import { PUBLIC_PAGES, SITE_URL } from "@/lib/navigation";

// Sinh /robots.txt: Google chỉ vào trang công khai; khu nội bộ, màn giám định và /login không được index.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ["/", "/giai/", ...PUBLIC_PAGES], disallow: ["/btc/", "/admin/", "/headjudge/", "/judge/", "/login"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
