import type { Metadata } from "next";
import { DemoDashboardView } from "@/features/cms";

export const metadata: Metadata = { title: "Dashboard cũ · Admin CMS" };

export default function Page() {
  return <DemoDashboardView />;
}
