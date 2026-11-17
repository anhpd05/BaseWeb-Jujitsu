import type { Metadata } from "next";
import { OrdersList } from "@/features/commerce/shop";

export const metadata: Metadata = { title: "Đơn hàng · Quản trị hệ thống" };

export default function Page() {
  return <OrdersList />;
}
