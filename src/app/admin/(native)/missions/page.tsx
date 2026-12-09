import type { Metadata } from "next";
import { MissionsList } from "@/features/identity/missions";

export const metadata: Metadata = { title: "Nhiệm vụ · Quản trị hệ thống" };

export default function Page() {
  return <MissionsList />;
}
