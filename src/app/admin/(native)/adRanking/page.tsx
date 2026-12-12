import type { Metadata } from "next";
import { Access } from "@/components/layout/Access";
import { PERMS } from "@/lib/permissions";
import { RankingView } from "@/features/pro";

export const metadata: Metadata = { title: "Xếp hạng · Quản trị hệ thống" };

export default function Page() {
  return (
    <Access perm={PERMS.PRO_RANKINGS_LIST}>
      <RankingView />
    </Access>
  );
}
