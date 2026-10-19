import type { Metadata } from "next";
import { ProEventsList } from "@/features/cms";

export const metadata: Metadata = { title: "Event PRO · Admin CMS" };

export default function Page() {
  return <ProEventsList />;
}
