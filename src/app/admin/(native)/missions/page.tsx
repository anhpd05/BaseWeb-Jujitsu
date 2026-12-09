import type { Metadata } from "next";
import { Access } from "@/components/layout/Access";
import { MissionsList } from "@/features/identity/missions";
import { PERMS } from "@/lib/permissions";

export const metadata: Metadata = { title: "Nhiệm vụ · Quản trị hệ thống" };

export default function Page() {
  return (
    <Access perm={PERMS.MISSIONS_LIST}>
      <MissionsList />
    </Access>
  );
}
