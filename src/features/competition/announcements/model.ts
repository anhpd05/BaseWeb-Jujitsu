import type { BadgeTone } from "@/components/ui";
import type { PushStatus } from "@/api/competition/announcements";
import type { AnnouncementType } from "@/types/domain";

// Nhãn và màu badge cho trạng thái gửi thông báo đẩy của một thông báo.
export const PUSH_STATUS_BADGE: Record<PushStatus, { label: string; tone: BadgeTone }> = {
  NONE: { label: "Chưa gửi đẩy", tone: "neutral" },
  SENT: { label: "Đã gửi đẩy", tone: "ok" },
  FAILED: { label: "Gửi đẩy lỗi", tone: "red" },
};

export const ANNOUNCEMENT_TYPES: Record<AnnouncementType, { label: string; color: string }> = {
  SCHEDULE: { label: "Lịch hoạt động", color: "var(--blueTx)" },
  GENERAL: { label: "Thông báo chung", color: "var(--ink)" },
  RULE: { label: "Điều lệ", color: "var(--amberTx)" },
  RESULT: { label: "Kết quả", color: "var(--redTx)" },
};

/** Images that are real URLs can be previewed; other markers only mean "has an image". */
export const isImageUrl = (v: string | null) => !!v && /^(blob:|https?:|\/)/.test(v);
