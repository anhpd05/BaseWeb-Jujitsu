import type { Metadata } from "next";
import { ProAthletesList } from "@/features/cms";

export const metadata: Metadata = { title: "VĐV PRO · Admin CMS" };

export default function Page() {
  return <ProAthletesList />;
}
