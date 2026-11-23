import type { Metadata } from "next";
import { LeaguesView } from "@/features/pro";

export const metadata: Metadata = { title: "Hệ thống giải · Admin CMS" };

export default function Page() {
  return <LeaguesView />;
}
