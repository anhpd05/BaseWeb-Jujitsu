"use client";

import { PageError } from "@/components/layout/PageStates";

// Lỗi lúc chạy ở trang công khai, /login và các màn toàn màn hình; lỗi trong root layout thì file này không bắt được.
export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  return <PageError error={error} retry={retry} standalone />;
}
