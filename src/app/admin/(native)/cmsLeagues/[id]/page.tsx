import type { Metadata } from "next";
import { LeagueDetail } from "@/features/cms";

export const metadata: Metadata = { title: "Chi tiết league · Admin CMS" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LeagueDetail id={+id} />;
}
