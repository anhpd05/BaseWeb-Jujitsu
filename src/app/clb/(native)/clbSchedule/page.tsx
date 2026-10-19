import type { Metadata } from "next";
import { PublishedScheduleView } from "@/features/schedule";
import { CLUB_SESSION } from "@/lib/session";

export const metadata: Metadata = { title: "Lịch thi đấu · CLB" };

export default function Page() {
  return <PublishedScheduleView viewer={{ role: "clb", unitId: CLUB_SESSION.unitId }} />;
}
