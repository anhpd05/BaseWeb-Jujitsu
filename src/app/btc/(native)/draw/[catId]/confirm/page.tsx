import type { Metadata } from "next";
import { DrawConfirmView } from "@/features/competition/brackets";

export const metadata: Metadata = { title: "Xác nhận bản nháp · Ban tổ chức" };

export default async function Page({ params }: { params: Promise<{ catId: string }> }) {
  const { catId } = await params;
  return <DrawConfirmView categoryId={catId} />;
}
