import type { Metadata } from "next";
import { AssignView } from "@/features/referees";

export const metadata: Metadata = { title: "Phân công · Ban tổ chức" };

export default function Page() {
  return <AssignView />;
}
