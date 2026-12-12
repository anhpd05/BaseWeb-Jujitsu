import type { Metadata } from "next";
import { Access } from "@/components/layout/Access";
import { PERMS } from "@/lib/permissions";
import { ProFightersView } from "@/features/pro";

export const metadata: Metadata = { title: "Võ sĩ PRO · Quản trị hệ thống" };

export default function Page() {
  return (
    <Access perm={PERMS.PRO_FIGHTERS_LIST}>
      <ProFightersView />
    </Access>
  );
}
