import type { Metadata } from "next";
import { Suspense } from "react";
import { RegisterEntriesView } from "@/features/competition/registration";

export const metadata: Metadata = { title: "Nhập đăng ký · Ban tổ chức" };

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterEntriesView />
    </Suspense>
  );
}
