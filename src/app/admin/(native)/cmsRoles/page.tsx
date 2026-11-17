import type { Metadata } from "next";
import { RolesView } from "@/features/identity/accounts";

export const metadata: Metadata = {
  title: "Vai trò & quyền · Quản trị hệ thống",
};

export default function Page() {
  return <RolesView />;
}
