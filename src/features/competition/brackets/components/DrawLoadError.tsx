"use client";

import { useRouter } from "next/navigation";
import { Alert, PageHeader } from "@/components/ui";

/** Màn sơ đồ khi không tải được nội dung hoặc sơ đồ (id sai, đã xóa, lỗi mạng): thay cho trang trắng. */
export function DrawLoadError() {
  const router = useRouter();
  return (
    <>
      <PageHeader tag="SƠ ĐỒ" back={{ label: "Tổng quan sơ đồ", onClick: () => router.push("/btc/draw") }} eyebrow="Sơ đồ thi đấu" title="Không tải được sơ đồ" />
      <Alert tone="err">Không tìm thấy nội dung hoặc sơ đồ của nội dung này; có thể nó đã bị xóa. Quay lại tổng quan để chọn lại.</Alert>
    </>
  );
}
