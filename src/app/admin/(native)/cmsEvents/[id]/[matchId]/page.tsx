import type { Metadata } from "next";
import { ProMatchDetail } from "@/features/cms";

export const metadata: Metadata = { title: "Chi tiết trận PRO · Admin CMS" };

export default async function Page({ params }: { params: Promise<{ id: string; matchId: string }> }) {
  const { id, matchId } = await params;
  return <ProMatchDetail eventId={+id} matchId={matchId} />;
}
