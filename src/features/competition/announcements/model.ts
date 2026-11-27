import type { AnnouncementType } from "@/types/domain";

export const ANNOUNCEMENT_TYPES: Record<AnnouncementType, { label: string; color: string; beltColor: string }> = {
  SCHEDULE: { label: "Lịch hoạt động", color: "var(--blueTx)", beltColor: "var(--blueTx)" },
  GENERAL: { label: "Thông báo chung", color: "var(--ink)", beltColor: "var(--ink)" },
  RULE: { label: "Điều lệ", color: "var(--gold)", beltColor: "var(--goldHi)" },
  RESULT: { label: "Kết quả", color: "var(--redTx)", beltColor: "var(--red)" },
};

/** Images that are real URLs can be previewed; other markers only mean "has an image". */
export const isImageUrl = (v: string | null) => !!v && /^(blob:|https?:|\/)/.test(v);
