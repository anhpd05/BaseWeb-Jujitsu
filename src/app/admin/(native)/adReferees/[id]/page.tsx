import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isPositiveIntId } from "@/lib/validate";
import { CatalogRefereeDetail } from "@/features/competition/referees";

export const metadata: Metadata = { title: "Hồ sơ trọng tài · Quản trị hệ thống" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // id không phải số nguyên dương thì vào trang 404, không gọi API với NaN.
  if (!isPositiveIntId(id)) notFound();
  return <CatalogRefereeDetail id={+id} base="/admin/adReferees" eyebrow="Tổng quan · Trọng tài" />;
}
