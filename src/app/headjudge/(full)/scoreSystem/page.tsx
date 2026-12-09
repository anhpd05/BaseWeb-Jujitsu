import type { Metadata } from "next";
import { DeskGate, ScoreSystemView } from "@/features/scoring/live-scoring";

export const metadata: Metadata = { title: "Bàn điều khiển · Trọng tài chính" };

export default function Page() {
  return (
    <DeskGate>
      <ScoreSystemView />
    </DeskGate>
  );
}
