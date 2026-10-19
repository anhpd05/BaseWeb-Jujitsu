import type { Metadata } from "next";
import { CompetitionsView } from "@/features/club-portal";
import { CLUB_SESSION } from "@/lib/session";

export const metadata: Metadata = { title: "Giải đấu · CLB" };

export default function Page() {
  return <CompetitionsView unitId={CLUB_SESSION.unitId} />;
}
