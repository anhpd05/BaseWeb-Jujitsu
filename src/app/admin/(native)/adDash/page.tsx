import type { Metadata } from "next";
import { SystemDashboard } from "@/features/pro";

export const metadata: Metadata = { title: "Tổng quan hệ thống · Quản trị hệ thống" };

export default function Page() {
  return <SystemDashboard />;
}
