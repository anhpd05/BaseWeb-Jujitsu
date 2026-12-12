import type { Metadata } from "next";
import { RefereeCatalogList } from "@/features/competition/referees";

export const metadata: Metadata = { title: "Trọng tài · Quản trị hệ thống" };

export default function Page() {
  return <RefereeCatalogList base="/admin/adReferees" eyebrow="Tổng quan · Trọng tài" title="Trọng tài" />;
}
