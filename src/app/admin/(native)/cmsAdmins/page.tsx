import type { Metadata } from "next";
import { AdminsList } from "@/features/cms";

export const metadata: Metadata = { title: "Tài khoản admin · Admin CMS" };

export default function Page() {
  return <AdminsList />;
}
