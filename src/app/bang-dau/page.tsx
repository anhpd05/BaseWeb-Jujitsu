import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicBracketView } from "@/features/competition/public-site";

export const metadata: Metadata = { title: "Bảng đấu · ViMMA" };

export default function PublicBracketPage() {
  return (
    <Suspense>
      <PublicBracketView />
    </Suspense>
  );
}
