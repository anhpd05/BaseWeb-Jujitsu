import type { Metadata } from "next";
import { RefereeCatalogList } from "@/features/competition/referees";

export const metadata: Metadata = { title: "Trọng tài · Admin CMS" };

export default function Page() {
  return <RefereeCatalogList base="/admin/adReferees" eyebrow="CMS · Trọng tài" title="Trọng tài" />;
}
