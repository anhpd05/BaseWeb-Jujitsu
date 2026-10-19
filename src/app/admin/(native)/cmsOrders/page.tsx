import type { Metadata } from "next";
import { OrdersList } from "@/features/cms";

export const metadata: Metadata = { title: "Đơn hàng · Admin CMS" };

export default function Page() {
  return <OrdersList />;
}
