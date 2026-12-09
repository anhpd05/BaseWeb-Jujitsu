import type { Metadata } from "next";
import { AuthProvider } from "@/context/AuthContext";
import { ScoreSystemView } from "@/features/scoring/live-scoring";
import { VENUE_MODE } from "@/lib/venue-mode";

export const metadata: Metadata = { title: "Bàn điều khiển · Trọng tài chính" };

// Chế độ venue: proxy không kiểm đăng nhập cloud cho màn này, AuthProvider kiểm token bàn (chưa có thì về /login).
export default function Page() {
  return VENUE_MODE ? (
    <AuthProvider area="headjudge">
      <ScoreSystemView />
    </AuthProvider>
  ) : (
    <ScoreSystemView />
  );
}
