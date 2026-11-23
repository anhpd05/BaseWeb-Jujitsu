import type { Metadata } from "next";
import { ProFightersView } from "@/features/pro";

export const metadata: Metadata = { title: "Võ sĩ PRO · Admin CMS" };

export default function Page() {
  return <ProFightersView />;
}
