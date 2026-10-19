import type { Metadata } from "next";
import { DemoDashboardView } from "@/features/cms";

export const metadata: Metadata = { title: "Dashboard cũ · Quản trị hệ thống" };

export default function Page() {
  return <DemoDashboardView />;
}
