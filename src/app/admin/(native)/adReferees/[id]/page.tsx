import type { Metadata } from "next";
import { CatalogRefereeDetail } from "@/features/competition/referees";

export const metadata: Metadata = { title: "Hồ sơ trọng tài · Admin CMS" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CatalogRefereeDetail id={+id} base="/admin/adReferees" />;
}
