import type { Metadata } from "next";
import { ErrorPagesView } from "@/features/system";

export const metadata: Metadata = { title: "Trang lỗi · Quản trị hệ thống" };

export default function Page() {
  return <ErrorPagesView />;
}
