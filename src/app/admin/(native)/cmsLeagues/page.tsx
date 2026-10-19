import type { Metadata } from "next";
import { LeaguesList } from "@/features/cms";

export const metadata: Metadata = { title: "Hệ thống giải · Admin CMS" };

export default function Page() {
  return <LeaguesList />;
}
