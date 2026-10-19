import type { Metadata } from "next";
import { RolesView } from "@/features/cms";

export const metadata: Metadata = { title: "Vai trò & quyền · Admin CMS" };

export default function Page() {
  return <RolesView />;
}
