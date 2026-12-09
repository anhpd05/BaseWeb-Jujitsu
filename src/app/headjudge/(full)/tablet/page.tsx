import type { Metadata } from "next";
import { AuthProvider } from "@/context/AuthContext";
import { TabletView } from "@/features/scoring/live-scoring";
import { VENUE_MODE } from "@/lib/venue-mode";

export const metadata: Metadata = { title: "Tablet · Trọng tài chính" };

// Chế độ venue: Tablet bấm được đồng hồ nên cần phiên bàn như Bàn điều khiển; AuthProvider kiểm token bàn (chưa có thì
// về /login). Backend giả: màn mở tự do như cũ.
export default function Page() {
  return VENUE_MODE ? (
    <AuthProvider area="headjudge">
      <TabletView />
    </AuthProvider>
  ) : (
    <TabletView />
  );
}
