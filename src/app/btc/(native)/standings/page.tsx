import type { Metadata } from "next";
import { ResultsView } from "@/features/results";

export const metadata: Metadata = { title: "Kết quả · Ban tổ chức" };

export default function Page() {
  return <ResultsView viewer={{ role: "btc" }} />;
}
