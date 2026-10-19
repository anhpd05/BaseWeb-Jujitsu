import type { Metadata } from "next";
import { ProductDetail } from "@/features/cms";

export const metadata: Metadata = { title: "Chi tiết sản phẩm · Admin CMS" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductDetail id={+id} />;
}
