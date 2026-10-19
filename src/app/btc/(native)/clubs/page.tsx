import type { Metadata } from "next";
import { ClubsView } from "@/features/clubs";

export const metadata: Metadata = { title: "CLB · Ban tổ chức" };

export default function Page() {
  return <ClubsView />;
}
