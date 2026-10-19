import type { Metadata } from "next";
import { Observer } from "@/features/live-scoring";

export const metadata: Metadata = { title: "Observer · Trọng tài chính" };

export default function Page() {
  return <Observer />;
}
