import type { Metadata } from "next";
import { ClubAnnouncementsView } from "@/features/club-portal";

export const metadata: Metadata = { title: "Thông báo · CLB" };

export default function Page() {
  return <ClubAnnouncementsView />;
}
