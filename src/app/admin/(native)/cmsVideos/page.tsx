import type { Metadata } from "next";
import { VideosList } from "@/features/competition/content";

export const metadata: Metadata = { title: "Video · Quản trị hệ thống" };

export default function Page() {
  return <VideosList />;
}
