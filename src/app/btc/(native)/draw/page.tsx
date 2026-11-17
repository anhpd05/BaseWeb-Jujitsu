import type { Metadata } from "next";
import { DrawView } from "@/features/competition/brackets";

export const metadata: Metadata = { title: "Sơ đồ thi đấu · Ban tổ chức" };

export default function Page() {
  return <DrawView />;
}
