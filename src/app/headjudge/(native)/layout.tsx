import { AppLayout } from "@/components/layout/AppLayout";
import { VenueDeskShell } from "@/features/scoring/live-scoring";
import { VENUE_MODE } from "@/lib/venue-mode";

// Shell for headjudge screens built on the new architecture. Chế độ venue (laptop sân): khung bàn trọng tài chính với mã
// bàn thay cho AppLayout, vì AppLayout cần tài khoản cloud (mất Internet là hỏng).
export default function Layout({ children }: { children: React.ReactNode }) {
  return VENUE_MODE ? <VenueDeskShell>{children}</VenueDeskShell> : <AppLayout role="headjudge">{children}</AppLayout>;
}
