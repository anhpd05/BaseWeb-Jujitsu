import type { Metadata } from "next";
import { HeadJudgeView } from "@/features/scoring/live-scoring";

export const metadata: Metadata = { title: "Giám sát · Trọng tài chính" };

export default function Page() {
  return <HeadJudgeView />;
}
