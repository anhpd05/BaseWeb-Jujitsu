import type { Metadata } from "next";
import { MatchesView } from "@/features/competition/matches";

export const metadata: Metadata = { title: "Trận đấu · Ban tổ chức" };

export default function Page() {
  return <MatchesView />;
}
