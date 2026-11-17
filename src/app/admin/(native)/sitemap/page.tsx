import type { Metadata } from "next";
import { SitemapView } from "@/features/system";

export const metadata: Metadata = { title: "Sitemap · Quản trị hệ thống" };

export default function Page() {
  return <SitemapView role="admin" />;
}
