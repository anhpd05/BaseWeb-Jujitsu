import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicResultsView } from "@/features/competition/public-site";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata("/ket-qua");

export default function PublicResultsPage() {
  return (
    <Suspense>
      <PublicResultsView />
    </Suspense>
  );
}
