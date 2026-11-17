import type { Metadata } from "next";
import { WeighListView } from "@/features/competition/weigh-in";

export const metadata: Metadata = { title: "Cân võ sĩ · Ban tổ chức" };

export default function Page() {
  return <WeighListView />;
}
