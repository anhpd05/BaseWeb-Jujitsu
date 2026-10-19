import type { Metadata } from "next";
import { ResultsView } from "@/features/results";
import { ROLE_INFO } from "@/lib/navigation";
import { CLUB_SESSION } from "@/lib/session";

export const metadata: Metadata = { title: "Kết quả · CLB" };

export default function Page() {
  return <ResultsView viewer={{ role: "clb", unitId: CLUB_SESSION.unitId, unitName: ROLE_INFO.clb.label }} />;
}
