"use client";

import { PageError } from "@/components/layout/PageStates";

// Lỗi lúc chạy ở một màn của khu Ban tổ chức; chỉ thay phần nội dung, Sidebar và Topbar vẫn dùng được.
export default function BtcError({ error, retry }: { error: unknown; retry: () => void }) {
  return <PageError error={error} retry={retry} />;
}
