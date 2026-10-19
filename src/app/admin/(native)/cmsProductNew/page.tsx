import type { Metadata } from "next";
import { ProductNewView } from "@/features/cms";

export const metadata: Metadata = { title: "Tạo sản phẩm · Admin CMS" };

export default function Page() {
  return <ProductNewView />;
}
