import type { Metadata } from "next";
import { Display3 } from "@/features/live-scoring";

export const metadata: Metadata = { title: "Đồng hồ · Trọng tài chính" };

export default function Page() {
  return <Display3 />;
}
