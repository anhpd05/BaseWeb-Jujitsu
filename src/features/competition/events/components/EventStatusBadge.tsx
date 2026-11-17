import { Badge, type BadgeTone } from "@/components/ui";
import type { EventStatus } from "@/types/domain";

const STATUS: Record<EventStatus, { label: string; tone: BadgeTone }> = {
  LIVE: { label: "Đang đấu", tone: "live" },
  UPCOMING: { label: "Sắp tới", tone: "navy" },
  ENDED: { label: "Đã kết thúc", tone: "neutral" },
};

export function EventStatusBadge({ status }: { status: EventStatus }) {
  const s = STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
