import { Badge } from "@/components/ui";
import type { RegistrationStatus } from "@/types/domain";
import { RegistrationStatusBadge } from "./RegistrationStatusBadge";

/** Status of an entry as a club sees it: BTC-removed entries get their own badge. */
export function EntryBadge({ status, removed }: { status: RegistrationStatus; removed?: boolean }) {
  return removed ? <Badge tone="red-outline">BTC đã gỡ</Badge> : <RegistrationStatusBadge status={status} />;
}
