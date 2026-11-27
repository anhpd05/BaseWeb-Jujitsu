import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicScheduleView } from "@/features/competition/public-site";
import { publicPageMetadata } from "@/lib/seo";

export const metadata: Metadata = publicPageMetadata("/lich-thi-dau");

export default function PublicSchedulePage() {
  return (
    <Suspense>
      <PublicScheduleView />
    </Suspense>
  );
}
