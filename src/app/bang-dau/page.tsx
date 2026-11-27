import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicBracketView } from "@/features/competition/public-site";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata("/bang-dau");

export default function PublicBracketPage() {
  return (
    <Suspense>
      <PublicBracketView />
    </Suspense>
  );
}
