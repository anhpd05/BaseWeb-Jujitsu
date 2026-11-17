import type { Metadata } from "next";
import { DashboardView } from "@/features/competition/dashboard";

export const metadata: Metadata = { title: "Dashboard · Ban tổ chức" };

export default function DashboardPage() {
  return <DashboardView />;
}
