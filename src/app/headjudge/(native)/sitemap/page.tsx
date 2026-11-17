import type { Metadata } from "next";
import { SitemapView } from "@/features/system";

export const metadata: Metadata = { title: "Sitemap · Trọng tài chính" };

export default function Page() {
  return <SitemapView role="headjudge" />;
}
