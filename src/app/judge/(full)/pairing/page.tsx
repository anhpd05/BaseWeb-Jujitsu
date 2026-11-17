import type { Metadata } from "next";
import { PairingView } from "@/features/scoring/judge-board";

export const metadata: Metadata = { title: "Ghép trận · Giám định" };

export default function Page() {
  return <PairingView />;
}
