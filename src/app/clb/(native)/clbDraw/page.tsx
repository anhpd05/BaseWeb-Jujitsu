import type { Metadata } from "next";
import { ClubDrawView } from "@/features/club-portal";
import { CLUB_SESSION } from "@/lib/session";

export const metadata: Metadata = { title: "Bảng đấu · CLB" };

export default function Page() {
  return <ClubDrawView unitId={CLUB_SESSION.unitId} />;
}
