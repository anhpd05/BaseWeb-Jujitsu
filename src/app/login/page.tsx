import type { Metadata } from "next";
import { LoginView } from "@/features/auth";

export const metadata: Metadata = { title: "Đăng nhập · ViMMA" };

export default function LoginPage() {
  return <LoginView />;
}
