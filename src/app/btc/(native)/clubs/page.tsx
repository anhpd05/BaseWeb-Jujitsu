import type { Metadata } from "next";
import { ClubsView } from "@/features/clubs";

export const metadata: Metadata = { title: "CLB & Tài khoản · Ban tổ chức" };

export default function Page() {
  return <ClubsView />;
}
