import type { Metadata } from "next";
import { AnnouncementsView } from "@/features/announcements";

export const metadata: Metadata = { title: "Thông báo · Ban tổ chức" };

export default function Page() {
  return <AnnouncementsView />;
}
