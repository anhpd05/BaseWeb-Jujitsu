import { PageLoading } from "@/components/layout/PageStates";

// Màn chờ khi chuyển tới trang công khai, /login và các màn toàn màn hình (không có khung khu).
export default function RootLoading() {
  return <PageLoading standalone />;
}
