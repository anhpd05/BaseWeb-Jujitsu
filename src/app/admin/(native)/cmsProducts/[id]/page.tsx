import type { Metadata } from "next";
import { ProductDetail } from "@/features/commerce/shop";

export const metadata: Metadata = {
  title: "Chi tiết sản phẩm · Quản trị hệ thống",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductDetail id={+id} />;
}
