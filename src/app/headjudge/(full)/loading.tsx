import { PageLoading } from "@/components/layout/PageStates";

// Màn chờ khi mở màn toàn màn hình của trọng tài chính (trình chiếu, quan sát, tablet): không có Sidebar/Topbar.
export default function HeadjudgeFullLoading() {
  return <PageLoading standalone />;
}
