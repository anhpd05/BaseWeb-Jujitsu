import type { Metadata } from "next";
import { PublishedScheduleView } from "@/features/schedule";

export const metadata: Metadata = { title: "Xem trước màn khán giả · Ban tổ chức" };

export default function Page() {
  return <PublishedScheduleView viewer={{ role: "btc" }} />;
}
