import type { Metadata } from "next";
import { SitemapView } from "@/features/system";

export const metadata: Metadata = { title: "Sitemap · Ban tổ chức" };

export default function Page() {
  return <SitemapView role="btc" />;
}
