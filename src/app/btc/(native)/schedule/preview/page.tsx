import type { Metadata } from "next";
import { PublishedScheduleView } from "@/features/competition/schedule";

export const metadata: Metadata = { title: "Xem trước màn khán giả · Ban tổ chức" };

export default function Page() {
  return <PublishedScheduleView />;
}
