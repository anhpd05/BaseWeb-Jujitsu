import type { Metadata } from "next";
import { AdminsList } from "@/features/cms";

export const metadata: Metadata = { title: "Tài khoản nội bộ · Quản trị hệ thống" };

export default function Page() {
  return <AdminsList />;
}
