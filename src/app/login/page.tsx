import type { Metadata } from "next";
import { Suspense } from "react";
import { PageLoading } from "@/components/layout/PageStates";
import { LoginView } from "@/features/identity/auth";

export const metadata: Metadata = {
  title: "Đăng nhập · ViMMA",
  description: "Đăng nhập khu nội bộ hệ thống thi đấu Jujitsu tại Đại hội Thể thao toàn quốc lần thứ X - 2026: Ban tổ chức, trọng tài chính, admin.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoading standalone />}>
      <LoginView />
    </Suspense>
  );
}
