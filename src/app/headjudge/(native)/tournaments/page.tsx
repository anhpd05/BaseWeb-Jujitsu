import type { Metadata } from "next";
import { TournamentsView } from "@/features/scoring/live-scoring";

export const metadata: Metadata = { title: "Chọn giải & sàn · Trọng tài chính" };

export default function Page() {
  return <TournamentsView />;
}
