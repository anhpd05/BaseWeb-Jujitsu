import type { Metadata } from "next";
import { RankingView } from "@/features/pro";

export const metadata: Metadata = { title: "Xếp hạng · Admin CMS" };

export default function Page() {
  return <RankingView />;
}
