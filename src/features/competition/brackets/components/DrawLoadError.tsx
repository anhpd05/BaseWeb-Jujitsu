"use client";

import { useRouter } from "next/navigation";
import { Alert, Icon, PageHeader } from "@/components/ui";

/** Màn sơ đồ khi không tải được nội dung hoặc sơ đồ (id sai, đã xóa, lỗi mạng): thay cho trang trắng. */
export function DrawLoadError() {
  const router = useRouter();
  return (
    <>
      <button type="button" className="back" onClick={() => router.push("/btc/draw")}>
        <Icon name="back" />
        {" Tổng quan sơ đồ"}
      </button>
      <PageHeader tag="SƠ ĐỒ" eyebrow="Sơ đồ thi đấu" title="Không tải được sơ đồ" />
      <Alert tone="err">Không tìm thấy nội dung hoặc sơ đồ của nội dung này; có thể nó đã bị xóa. Quay lại tổng quan để chọn lại.</Alert>
    </>
  );
}
