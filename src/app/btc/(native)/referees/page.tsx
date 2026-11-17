import type { Metadata } from "next";
import { RefereesView } from "@/features/competition/referees";

export const metadata: Metadata = { title: "Trọng tài của giải · Ban tổ chức" };

export default function Page() {
  return <RefereesView />;
}
