import type { Metadata } from "next";
import { VideosList } from "@/features/cms";

export const metadata: Metadata = { title: "Video · Admin CMS" };

export default function Page() {
  return <VideosList />;
}
