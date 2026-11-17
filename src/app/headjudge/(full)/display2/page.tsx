import type { Metadata } from "next";
import { Display2 } from "@/features/scoring/live-scoring";

export const metadata: Metadata = { title: "Trình chiếu 2 · Trọng tài chính" };

export default function Page() {
  return <Display2 />;
}
