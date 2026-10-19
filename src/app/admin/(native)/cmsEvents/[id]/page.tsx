import type { Metadata } from "next";
import { ProEventDetail } from "@/features/cms";

export const metadata: Metadata = { title: "Chi tiết event · Admin CMS" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProEventDetail id={+id} />;
}
