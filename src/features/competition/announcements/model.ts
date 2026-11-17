import type { AnnouncementType } from "@/types/domain";

export const ANNOUNCEMENT_TYPES: Record<AnnouncementType, { label: string; color: string; beltColor: string }> = {
  SCHEDULE: { label: "Lịch hoạt động", color: "var(--blue)", beltColor: "#7F9CC4" },
  GENERAL: { label: "Thông báo chung", color: "var(--ink)", beltColor: "#FBF8F1" },
  RULE: { label: "Điều lệ", color: "var(--gold)", beltColor: "#E0B455" },
  RESULT: { label: "Kết quả", color: "var(--red)", beltColor: "#D3381C" },
};

/** Images that are real URLs can be previewed; other markers only mean "has an image". */
export const isImageUrl = (v: string | null) => !!v && /^(blob:|https?:|\/)/.test(v);
