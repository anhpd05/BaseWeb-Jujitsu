import type { Metadata } from "next";
import { Suspense } from "react";
import { LockView } from "@/features/competition/categories";

export const metadata: Metadata = { title: "Khóa danh sách · Ban tổ chức" };

export default function LockPage() {
  return (
    <Suspense>
      <LockView />
    </Suspense>
  );
}
