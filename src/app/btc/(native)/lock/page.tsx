import type { Metadata } from "next";
import { Suspense } from "react";
import { LockView, LockViewFallback } from "@/features/competition/categories";

export const metadata: Metadata = { title: "Khóa danh sách · Ban tổ chức" };

// Ghép màn khóa danh sách với nội dung chờ khi đọc tham số URL.
export default function LockPage() {
  return (
    <Suspense fallback={<LockViewFallback />}>
      <LockView />
    </Suspense>
  );
}
