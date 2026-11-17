import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicResultsView } from "@/features/competition/public-site";

export const metadata: Metadata = { title: "Kết quả · ViMMA" };

export default function PublicResultsPage() {
  return (
    <Suspense>
      <PublicResultsView />
    </Suspense>
  );
}
