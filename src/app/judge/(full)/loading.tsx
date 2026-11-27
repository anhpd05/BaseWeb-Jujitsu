import { PageLoading } from "@/components/layout/PageStates";

// Màn chờ khi mở màn của giám định (ghép trận, bảng chấm): không có Sidebar/Topbar.
export default function JudgeFullLoading() {
  return <PageLoading standalone />;
}
