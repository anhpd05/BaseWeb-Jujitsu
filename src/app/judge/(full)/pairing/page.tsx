import type { Metadata } from "next";
import { PairingView } from "@/features/judge-board";

export const metadata: Metadata = { title: "Ghép trận · Giám định" };

export default function Page() {
  return <PairingView />;
}
