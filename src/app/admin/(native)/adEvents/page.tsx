import type { Metadata } from "next";
import { Access } from "@/components/layout/Access";
import { PERMS } from "@/lib/permissions";
import { ProEventsView } from "@/features/pro";

export const metadata: Metadata = { title: "Event PRO · Admin CMS" };

export default function Page() {
  return (
    <Access perm={PERMS.PRO_EVENTS_LIST}>
      <ProEventsView />
    </Access>
  );
}
