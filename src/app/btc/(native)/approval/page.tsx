import type { Metadata } from "next";
import { ApprovalView } from "@/features/registration";

export const metadata: Metadata = { title: "Duyệt đăng ký · Ban tổ chức" };

export default function ApprovalPage() {
  return <ApprovalView />;
}
