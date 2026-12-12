import type { Metadata } from "next";
import { Suspense } from "react";
import { AthletesView, AthletesViewFallback } from "@/features/competition/athletes";

export const metadata: Metadata = { title: "Vận động viên · Ban tổ chức" };

// Ghép màn vận động viên với nội dung chờ khi đọc tham số URL.
export default function AthletesPage() {
  return (
    <Suspense fallback={<AthletesViewFallback />}>
      <AthletesView />
    </Suspense>
  );
}
