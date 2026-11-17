import type { Metadata } from "next";
import { Suspense } from "react";
import { AthletesView } from "@/features/competition/athletes";

export const metadata: Metadata = { title: "Vận động viên · Ban tổ chức" };

export default function AthletesPage() {
  return (
    <Suspense>
      <AthletesView />
    </Suspense>
  );
}
