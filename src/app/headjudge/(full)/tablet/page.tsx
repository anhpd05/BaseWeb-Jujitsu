import type { Metadata } from "next";
import { TabletView, VenueAuthGate } from "@/features/scoring/live-scoring";

export const metadata: Metadata = { title: "Tablet · Trọng tài chính" };

export default function Page() {
  return (
    <VenueAuthGate>
      <TabletView />
    </VenueAuthGate>
  );
}
