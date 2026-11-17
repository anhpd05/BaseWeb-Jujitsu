import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginView } from "@/features/identity/auth";

export const metadata: Metadata = { title: "Đăng nhập · ViMMA" };

export default function LoginPage() {
  return (
    <Suspense>
      <LoginView />
    </Suspense>
  );
}
