import type { Metadata } from "next";
import { GuideView } from "@/features/guide";

export const metadata: Metadata = { title: "Hướng dẫn sử dụng · Ban tổ chức" };

export default function GuidePage() {
  return <GuideView />;
}
