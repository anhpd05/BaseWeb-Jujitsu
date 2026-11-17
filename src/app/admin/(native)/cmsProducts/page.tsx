import type { Metadata } from "next";
import { ProductsList } from "@/features/commerce/shop";

export const metadata: Metadata = { title: "Sản phẩm · Quản trị hệ thống" };

export default function Page() {
  return <ProductsList />;
}
