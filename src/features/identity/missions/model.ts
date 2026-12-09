import type { MissionAction, MissionPeriod, MissionTracking } from "@/api/identity/missions";

// Nhãn tiếng Việt của kỳ, việc phải làm và cách cộng tiến độ, dùng cho bảng và form.
export const PERIOD_LABEL: Record<MissionPeriod, string> = { DAILY: "Hằng ngày", WEEKLY: "Hằng tuần" };
export const ACTION_LABEL: Record<MissionAction, string> = {
  LOGIN: "Đăng nhập",
  WATCH_VIDEO: "Xem video",
  WATCH_LIVE: "Xem trực tiếp",
  READ_RULES: "Đọc luật",
  VIEW_ATHLETE: "Xem hồ sơ võ sĩ",
  BUY_PRODUCT: "Mua hàng",
};
export const TRACKING_LABEL: Record<MissionTracking, string> = { CLIENT: "App báo", SYSTEM: "Hệ thống tự cộng" };
