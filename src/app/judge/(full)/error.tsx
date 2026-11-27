"use client";

import { PageError } from "@/components/layout/PageStates";

// Lỗi lúc chạy ở màn của giám định; khung đứng riêng vì không có Sidebar/Topbar.
export default function JudgeFullError({ error, retry }: { error: unknown; retry: () => void }) {
  return <PageError error={error} retry={retry} standalone />;
}
