import type { Metadata } from "next";
import { BracketDetailView } from "@/features/brackets";
import { CLUB_SESSION } from "@/lib/session";

export const metadata: Metadata = { title: "Chi tiết bảng đấu · CLB" };

export default async function Page({ params }: { params: Promise<{ catId: string }> }) {
  const { catId } = await params;
  return <BracketDetailView categoryId={catId} viewer={{ role: "clb", unitId: CLUB_SESSION.unitId }} />;
}
