import type { Metadata } from "next";
import { OrderDetail } from "@/features/commerce/shop";

export const metadata: Metadata = {
  title: "Chi tiết đơn hàng · Quản trị hệ thống",
};

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetail code={id} />;
}
