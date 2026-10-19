import type { Metadata } from "next";
import { RolesView } from "@/features/cms";

export const metadata: Metadata = { title: "Vai trò & quyền · Quản trị hệ thống" };

export default function Page() {
  return <RolesView />;
}
