import type { BadgeTone } from "@/components/ui";

export const money = (n: number) => `${Number(n).toLocaleString("vi-VN")} ₫`;

export const ORDER_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  PAID: { label: "Đã thanh toán", tone: "blue" },
  APPROVED: { label: "Đã duyệt", tone: "ok" },
  READY_TO_SHIP: { label: "Sẵn sàng giao", tone: "teal" },
  CANCELLED: { label: "Đã hủy", tone: "red" },
  RETURN_REQUESTED: { label: "Yêu cầu trả", tone: "pending" },
  APPROVED_RETURN: { label: "Chấp nhận trả", tone: "pending" },
  RETURN_REJECTED: { label: "Từ chối trả", tone: "red" },
  RETURNED: { label: "Đã trả hàng", tone: "neutral" },
  REFUNDED: { label: "Đã hoàn tiền", tone: "ink" },
};
export const orderStatus = (s: string) => ORDER_STATUS[s] ?? { label: s, tone: "neutral" as BadgeTone };

export const PRO_EVENT_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  UPCOMING: { label: "Sắp tới", tone: "navy" },
  LIVE: { label: "Đang đấu", tone: "live" },
  ENDED: { label: "Đã kết thúc", tone: "neutral" },
};
export const PRO_MATCH_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  SCHEDULED: { label: "Chưa diễn ra", tone: "blue" },
  FINISHED: { label: "Đã kết thúc", tone: "neutral" },
};
