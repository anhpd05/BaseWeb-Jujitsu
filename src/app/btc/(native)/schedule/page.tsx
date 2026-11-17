import type { Metadata } from "next";
import { ScheduleView } from "@/features/competition/schedule";

export const metadata: Metadata = { title: "Lịch thi đấu · Ban tổ chức" };

export default function Page() {
  return <ScheduleView />;
}
