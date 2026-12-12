import type { Metadata } from "next";
import { ScoreSystemView, VenueAuthGate } from "@/features/scoring/live-scoring";

export const metadata: Metadata = { title: "Bàn điều khiển · Trọng tài chính" };

export default function Page() {
  return (
    <VenueAuthGate>
      <ScoreSystemView />
    </VenueAuthGate>
  );
}
