"use client";

import { useRouter } from "next/navigation";
import { Card, ErrorState, LoadingState, PageHeader } from "@/components/ui";

/** Màn sơ đồ khi không tải được nội dung hoặc sơ đồ (id sai, đã xóa, lỗi mạng): thay cho trang trắng. */
export function DrawLoadError({ onRetry, title = "Chi tiết sơ đồ" }: { onRetry: () => void; title?: string }) {
  const router = useRouter();
  return (
    <>
      <PageHeader back={{ label: "Tổng quan sơ đồ", onClick: () => router.push("/btc/draw") }} eyebrow="Tổ chức giải · Sơ đồ thi đấu" title={title} />
      <ErrorState what="sơ đồ thi đấu" onRetry={onRetry} />
    </>
  );
}

// Giữ tiêu đề và đường về tổng quan khi màn chi tiết đang tải.
export function DrawLoading({ title }: { title: string }) {
  const router = useRouter();
  return (
    <>
      <PageHeader back={{ label: "Tổng quan sơ đồ", onClick: () => router.push("/btc/draw") }} eyebrow="Tổ chức giải · Sơ đồ thi đấu" title={title} />
      <Card><LoadingState label="Đang tải thông tin sơ đồ…" /></Card>
    </>
  );
}
