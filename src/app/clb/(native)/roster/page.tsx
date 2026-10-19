import type { Metadata } from "next";
import { RosterView } from "@/features/athletes";
import { ROLE_INFO } from "@/lib/navigation";
import { CLUB_SESSION } from "@/lib/session";

export const metadata: Metadata = { title: "VĐV của tôi · CLB" };

export default function Page() {
  return <RosterView unitId={CLUB_SESSION.unitId} unitName={ROLE_INFO.clb.label} />;
}
