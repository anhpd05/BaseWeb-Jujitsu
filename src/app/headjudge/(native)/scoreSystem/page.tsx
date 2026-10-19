import type { Metadata } from "next";
import { ScoreSystemView } from "@/features/live-scoring";

export const metadata: Metadata = { title: "Bàn điều khiển · Trọng tài chính" };

export default function Page() {
  return <ScoreSystemView />;
}
