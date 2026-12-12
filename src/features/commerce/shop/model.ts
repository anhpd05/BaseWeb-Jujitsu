import type { BadgeTone } from "@/components/ui";
import type { OrderAction, OrderStatus, ProductTag } from "@/api/commerce/shop";
import { formatNumber } from "@/lib/format";
import type { PermCode } from "@/lib/permissions";

/** "1.280.000đ" — letter đ (in every font, upper-cases to Đ like the design), not the ₫ sign Barlow lacks. */
export const money = (n: number) => `${formatNumber(Number(n))}đ`;

/** Nhãn và màu của từng trạng thái đơn (BE: BE-Jujitsu/Docs/api-commerce.md mục 5). */
export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: BadgeTone }> = {
  PENDING_PAYMENT: { label: "Chờ thanh toán", tone: "pending" },
  PAID: { label: "Đã thanh toán", tone: "ok" },
  APPROVED: { label: "Đã duyệt", tone: "blue" },
  SHIPPING: { label: "Đang giao", tone: "teal" },
  DELIVERED: { label: "Đã giao", tone: "navy" },
  COMPLETED: { label: "Hoàn tất", tone: "ok" },
  CANCELLED: { label: "Đã hủy", tone: "neutral" },
  REFUND_PENDING: { label: "Chờ hoàn tiền", tone: "pending" },
  REFUNDED: { label: "Đã hoàn tiền", tone: "outline" },
};
// Trạng thái lạ (BE thêm mới mà web chưa cập nhật) hiện nguyên mã, màu trung tính.
export const orderStatus = (s: string) => ORDER_STATUS[s as OrderStatus] ?? { label: s, tone: "neutral" as BadgeTone };

/** Đơn đã nhận tiền (tính doanh thu): từ PAID tới COMPLETED; hoàn tiền rồi thì không tính. */
export const REVENUE_STATUSES: readonly OrderStatus[] = ["PAID", "APPROVED", "SHIPPING", "DELIVERED", "COMPLETED"];

/** Ai hủy đơn, như CMS ghi. */
export const CANCELLED_BY_LABEL: Record<"USER" | "ADMIN" | "SYSTEM", string> = {
  USER: "Khách hủy",
  ADMIN: "BTC hủy",
  SYSTEM: "Hết hạn thanh toán",
};

/** Một nút xử lý đơn trên CMS: hiện khi đơn ở trạng thái `from`, cần quyền `perm`; `note` = mở hộp nhập ghi chú. */
export type OrderStep = {
  action: OrderAction;
  label: string;
  perm: PermCode;
  from: readonly OrderStatus[];
  primary?: boolean;
  note?: { label: string; required: boolean };
  confirm?: string;
};

/** Các bước xử lý đơn của BTC, theo đúng bảng chuyển trạng thái của BE. */
export const ORDER_STEPS: OrderStep[] = [
  { action: "approve", label: "Duyệt đơn", perm: "ORDERS_APPROVE", from: ["PAID"], primary: true },
  { action: "ship", label: "Giao hàng", perm: "ORDERS_SHIP", from: ["APPROVED"], primary: true, note: { label: "Mã vận đơn / ghi chú giao hàng", required: false } },
  { action: "deliver", label: "Đã giao", perm: "ORDERS_DELIVER", from: ["SHIPPING"], primary: true, confirm: "Xác nhận khách đã nhận hàng." },
  { action: "complete", label: "Hoàn tất", perm: "ORDERS_COMPLETE", from: ["DELIVERED"], primary: true, confirm: "Đóng đơn khi khách không tự bấm đã nhận." },
  { action: "cancel", label: "Hủy đơn", perm: "ORDERS_CANCEL", from: ["PENDING_PAYMENT", "PAID", "APPROVED"], note: { label: "Lý do hủy", required: true } },
  { action: "refund", label: "Xác nhận đã hoàn tiền", perm: "ORDERS_REFUND", from: ["REFUND_PENDING"], primary: true, note: { label: "Mã giao dịch chuyển khoản hoàn", required: true } },
];

/** Product labels set by the shop (`tag`); null means none. */
export const PRODUCT_TAG: Record<ProductTag, { label: string; tone: BadgeTone }> = {
  HOT: { label: "Bán chạy", tone: "red" },
  POPULAR: { label: "Được ưa chuộng", tone: "blue" },
  NEW: { label: "Mới", tone: "teal" },
};
// Nhãn của sản phẩm; không gắn nhãn thì undefined.
export const productTag = (t: ProductTag | null) => (t ? PRODUCT_TAG[t] : undefined);

/** Variant stock reads "low" under this many units. */
export const LOW_STOCK = 5;
