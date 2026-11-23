import type { Metadata } from "next";
import { PageNotFound } from "@/components/layout/PageStates";

export const metadata: Metadata = { title: "Không tìm thấy trang · ViMMA" };

// Trang 404 cho mọi đường dẫn không khớp màn nào (kể cả /btc/abc); Next tự trả status 404 và thêm noindex.
export default function NotFound() {
  return <PageNotFound />;
}
