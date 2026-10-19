import type { Metadata } from "next";
import { ProductsList } from "@/features/cms";

export const metadata: Metadata = { title: "Sản phẩm · Admin CMS" };

export default function Page() {
  return <ProductsList />;
}
