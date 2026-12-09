import type { Metadata } from "next";
import { JudgeLoginView } from "@/features/scoring/judge-board";

export const metadata: Metadata = {
  title: "Đăng nhập giám định · ViMMA",
  description: "Giám định vào bàn chấm điểm Jujitsu bằng PIN do trọng tài chính cấp, không cần tài khoản.",
};

export default function JudgeLoginPage() {
  return <JudgeLoginView />;
}
