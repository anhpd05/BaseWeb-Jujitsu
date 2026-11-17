import type { Metadata } from "next";
import { Suspense } from "react";
import { PublicScheduleView } from "@/features/competition/public-site";

export const metadata: Metadata = { title: "Lịch thi đấu · ViMMA" };

export default function PublicSchedulePage() {
  return (
    <Suspense>
      <PublicScheduleView />
    </Suspense>
  );
}
