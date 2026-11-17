import type { Metadata } from "next";
import { JudgeBoardView } from "@/features/scoring/judge-board";

export const metadata: Metadata = { title: "Bảng chấm · Giám định" };

export default function Page() {
  return <JudgeBoardView />;
}
