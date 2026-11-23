import type { Metadata } from "next";
import { ProEventsView } from "@/features/pro";

export const metadata: Metadata = { title: "Event PRO · Admin CMS" };

export default function Page() {
  return <ProEventsView />;
}
