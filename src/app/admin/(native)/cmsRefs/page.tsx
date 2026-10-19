import type { Metadata } from "next";
import { RefereeCatalogList } from "@/features/cms";

export const metadata: Metadata = { title: "Trọng tài (catalog) · Admin CMS" };

export default function Page() {
  return <RefereeCatalogList />;
}
