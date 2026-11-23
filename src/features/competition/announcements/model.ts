import type { AnnouncementType } from "@/types/domain";

export const ANNOUNCEMENT_TYPES: Record<AnnouncementType, { label: string; color: string; beltColor: string }> = {
  SCHEDULE: { label: "Lịch hoạt động", color: "var(--blue)", beltColor: "#7FA2FF" },
  GENERAL: { label: "Thông báo chung", color: "var(--ink)", beltColor: "#F4F4F5" },
  RULE: { label: "Điều lệ", color: "var(--gold)", beltColor: "#E0B455" },
  RESULT: { label: "Kết quả", color: "var(--red)", beltColor: "#D4111B" },
};

/** Images that are real URLs can be previewed; other markers only mean "has an image". */
export const isImageUrl = (v: string | null) => !!v && /^(blob:|https?:|\/)/.test(v);
