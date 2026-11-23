import type { BadgeTone } from "@/components/ui";

/** "1.280.000đ" — letter đ (in every font, upper-cases to Đ like the design), not the ₫ sign Barlow lacks. */
export const money = (n: number) => `${Number(n).toLocaleString("vi-VN")}đ`;

/**
 * Shop order states of saga 2 (báo cáo kiến trúc, mục 3.3 V1): PENDING_PAYMENT → PAID when the SePay IPN succeeds,
 * → CANCELLED when it fails or the 10-minute hold expires. Commerce moves every state; the CMS only reads them.
 */
export const ORDER_STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "pending" },
  PAID: { label: "Đã thanh toán", tone: "ok" },
  CANCELLED: { label: "Đã hủy", tone: "red" },
};
export const orderStatus = (s: string) => ORDER_STATUS[s] ?? { label: s, tone: "neutral" as BadgeTone };

const PAYMENT_LABEL: Record<string, string> = {
  PENDING_PAYMENT: "Chưa thanh toán",
  PAID: "Đã thanh toán",
  CANCELLED: "Không thanh toán",
};
/** Payment status shown next to the order — read-only. An unknown status never reads as paid. */
export const paymentStatus = (s: string) => PAYMENT_LABEL[s] ?? "—";

export const PAYMENT_NOTE = "Trạng thái thanh toán do commerce xác nhận qua IPN SePay; FE chỉ hiển thị.";
