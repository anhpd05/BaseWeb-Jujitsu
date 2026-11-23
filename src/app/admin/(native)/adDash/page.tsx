import type { Metadata } from "next";
import { SystemDashboard } from "@/features/pro";

export const metadata: Metadata = { title: "Tổng quan hệ thống · Admin CMS" };

export default function Page() {
  return <SystemDashboard />;
}
