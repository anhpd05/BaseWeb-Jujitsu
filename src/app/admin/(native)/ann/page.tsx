import type { Metadata } from "next";
import { AnnouncementsView } from "@/features/competition/announcements";

export const metadata: Metadata = { title: "Thông báo · Quản trị hệ thống" };

export default function Page() {
  return <AnnouncementsView />;
}
