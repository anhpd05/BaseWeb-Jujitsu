import type { Metadata } from "next";
import { Display1 } from "@/features/scoring/live-scoring";

export const metadata: Metadata = { title: "Trình chiếu 1 · Trọng tài chính" };

export default function Page() {
  return <Display1 />;
}
