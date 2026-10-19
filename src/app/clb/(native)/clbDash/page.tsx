import type { Metadata } from "next";
import { ClubDashboardView } from "@/features/club-portal";
import { CLUB_SESSION } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard · CLB" };

export default function Page() {
  return <ClubDashboardView unitId={CLUB_SESSION.unitId} />;
}
