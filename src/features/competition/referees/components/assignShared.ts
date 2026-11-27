import type { MatchStatus } from "@/types/domain";

/** Badge classes of match statuses, used inside custom badges that also carry an icon. */
export const MATCH_STATUS_BADGE: Partial<Record<MatchStatus, { label: string; cls: string }>> = {
  SCHEDULED: { label: "Chưa diễn ra", cls: "b-blue" },
  FIGHTING: { label: "Đang đấu", cls: "b-live live" },
  FINISHED: { label: "Đã kết thúc", cls: "" },
  BYE: { label: "BYE", cls: "" },
};
