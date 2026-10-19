import type { Metadata } from "next";
import { CatalogRefereeDetail } from "@/features/cms";

export const metadata: Metadata = { title: "Chi tiết trọng tài · Admin CMS" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CatalogRefereeDetail id={+id} />;
}
