import type { Metadata } from "next";
import { RefereeCatalogList } from "@/features/competition/referees";

export const metadata: Metadata = { title: "Hồ sơ trọng tài · Ban tổ chức" };

export default function Page() {
  return <RefereeCatalogList />;
}
