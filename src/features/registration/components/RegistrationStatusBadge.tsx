import { Badge } from "@/components/ui";
import type { RegistrationStatus } from "@/types/domain";
import { STATUS_BADGE } from "../model";

export function RegistrationStatusBadge({ status }: { status: RegistrationStatus }) {
  const s = STATUS_BADGE[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
