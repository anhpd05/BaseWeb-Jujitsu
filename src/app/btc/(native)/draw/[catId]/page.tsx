import type { Metadata } from "next";
import { BracketDetailView } from "@/features/brackets";

export const metadata: Metadata = { title: "Chi tiết sơ đồ · Ban tổ chức" };

export default async function Page({ params }: { params: Promise<{ catId: string }> }) {
  const { catId } = await params;
  return <BracketDetailView categoryId={catId} viewer={{ role: "btc" }} />;
}
