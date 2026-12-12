import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterEntriesView, RegisterEntriesFallback } from "@/features/competition/registration";

export const metadata: Metadata = { title: "Nhập đăng ký · Ban tổ chức" };

// Ghép màn nhập đăng ký với nội dung chờ khi đọc tham số URL.
export default function RegisterPage() {
  return (
    <Suspense fallback={<RegisterEntriesFallback />}>
      <RegisterEntriesView />
    </Suspense>
  );
}
