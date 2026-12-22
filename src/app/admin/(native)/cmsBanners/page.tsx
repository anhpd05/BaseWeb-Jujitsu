import type { Metadata } from "next";
import { BannersList } from "@/features/competition/banners";

export const metadata: Metadata = { title: "Banner · Quản trị hệ thống" };

export default function Page() {
  return <BannersList />;
}
