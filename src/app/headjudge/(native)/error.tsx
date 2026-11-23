"use client";

import { PageError } from "@/components/layout/PageStates";

// Lỗi lúc chạy ở một màn của khu Trọng tài chính; chỉ thay phần nội dung, Sidebar và Topbar vẫn dùng được.
export default function HeadjudgeError({ error, retry }: { error: unknown; retry: () => void }) {
  return <PageError error={error} retry={retry} />;
}
