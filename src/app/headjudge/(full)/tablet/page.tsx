import type { Metadata } from "next";
import { TabletView } from "@/features/live-scoring";

export const metadata: Metadata = { title: "Tablet · Trọng tài chính" };

export default function Page() {
  return <TabletView />;
}
