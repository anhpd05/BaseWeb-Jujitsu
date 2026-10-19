import type { Metadata } from "next";
import { ProAthleteDetail } from "@/features/cms";

export const metadata: Metadata = { title: "Chi tiết VĐV PRO · Admin CMS" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProAthleteDetail id={+id} />;
}
