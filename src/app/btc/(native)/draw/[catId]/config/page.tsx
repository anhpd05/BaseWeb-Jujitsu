import type { Metadata } from "next";
import { DrawConfigView } from "@/features/competition/brackets";

export const metadata: Metadata = { title: "Cấu hình sơ đồ · Ban tổ chức" };

export default async function Page({ params }: { params: Promise<{ catId: string }> }) {
  const { catId } = await params;
  return <DrawConfigView categoryId={catId} />;
}
