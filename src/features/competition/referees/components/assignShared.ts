import type { BadgeTone } from "@/components/ui";
import type { MatchStatus } from "@/types/domain";

/** Nhãn tiếng Việt và màu trạng thái trận trong màn phân công. */
export const MATCH_STATUS_BADGE: Partial<Record<MatchStatus, { label: string; tone: BadgeTone }>> = {
  SCHEDULED: { label: "Chưa diễn ra", tone: "blue" },
  FIGHTING: { label: "Đang đấu", tone: "live" },
  FINISHED: { label: "Đã kết thúc", tone: "neutral" },
  BYE: { label: "Miễn đấu", tone: "neutral" },
};
