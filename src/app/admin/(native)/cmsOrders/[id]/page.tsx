import type { Metadata } from "next";
import { OrderDetail } from "@/features/cms";

export const metadata: Metadata = { title: "Chi tiết đơn hàng · Admin CMS" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetail code={id} />;
}
