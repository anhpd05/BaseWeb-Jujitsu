import { PageLoading } from "@/components/layout/PageStates";

// Màn chờ khi chuyển giữa các màn của khu Quản trị hệ thống; Sidebar và Topbar vẫn hiện.
export default function AdminLoading() {
  return <PageLoading />;
}
