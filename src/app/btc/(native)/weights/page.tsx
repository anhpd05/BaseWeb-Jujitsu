import type { Metadata } from "next";
import { WeightsView } from "@/features/categories";

export const metadata: Metadata = { title: "Hạng cân & Nội dung · Ban tổ chức" };

export default function Page() {
  return <WeightsView />;
}
