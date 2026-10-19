import type { Metadata } from "next";
import { SitemapView } from "@/features/docs";

export const metadata: Metadata = { title: "Sitemap · Admin CMS" };

export default function Page() {
  return <SitemapView role="admin" />;
}
