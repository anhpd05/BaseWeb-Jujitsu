"use client";

import { PageError } from "@/components/layout/PageStates";

// Lỗi lúc chạy ở màn toàn màn hình của trọng tài chính; khung đứng riêng vì không có Sidebar/Topbar.
export default function HeadjudgeFullError({ error, retry }: { error: unknown; retry: () => void }) {
  return <PageError error={error} retry={retry} standalone />;
}
