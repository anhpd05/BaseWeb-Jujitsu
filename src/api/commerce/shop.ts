// commerce · cửa hàng: sản phẩm, biến thể và đơn hàng (commerce_db). Hợp đồng BE: BE-Jujitsu/Docs/api-commerce.md.
// Trạng thái tiền chỉ do IPN của SePay đổi (PENDING_PAYMENT → PAID); CMS duyệt, giao, hủy, xác nhận hoàn tiền.
import { commerce } from "@/lib/http";
import type { Query } from "@/types/gateway.http";
import { toLocalDateTime, toLocalDateTimeOrNull } from "../competition/wire";

/** Nhãn nổi bật của sản phẩm (BE gửi chữ hoa HOT/POPULAR/NEW). */
export type ProductTag = "HOT" | "POPULAR" | "NEW";

/** Một biến thể (size, màu) của sản phẩm; id dùng cho route sửa, xóa. */
export type ProductVariant = {
  id: number;
  name: string;
  /** Tồn kho còn bán được. */
  qty: number;
  price: number;
  /** Giá gạch ngang hiển thị; bằng giá bán khi không giảm giá. */
  display: number;
  sold: number;
  active: boolean;
};
export type Product = {
  id: number;
  name: string;
  description: string;
  /** Ảnh bìa (đường dẫn https), null = chưa có. */
  imageUrl: string | null;
  /** Thư viện ảnh thêm, tối đa 10. */
  images: string[];
  price: number;
  display: number;
  sold: number;
  views: number;
  active: boolean;
  tag: ProductTag | null;
  optionLabel: string;
  updated: string;
  variants: ProductVariant[];
};

/** Trạng thái đơn (BE: shop_orders.status). */
export type OrderStatus = "PENDING_PAYMENT" | "PAID" | "APPROVED" | "SHIPPING" | "DELIVERED" | "COMPLETED" | "CANCELLED" | "REFUND_PENDING" | "REFUNDED";

export type Order = {
  code: string;
  customer: string;
  phone: string;
  address: string;
  deliveryNote: string;
  items: { name: string; qty: number; price: number }[];
  ship: number;
  total: number;
  status: OrderStatus;
  /** Giờ địa phương "YYYY-MM-DDTHH:mm". */
  created: string;
  expiresAt: string;
  paidAt: string | null;
  approvedAt: string | null;
  shippedAt: string | null;
  shippingNote: string;
  deliveredAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelledBy: "USER" | "ADMIN" | "SYSTEM" | null;
  reason: string;
  refundedAt: string | null;
  refundNote: string;
};

export type NewProductInput = {
  name: string;
  description: string;
  /** Link ảnh bìa; "" = không có. */
  imageUrl: string;
  /** Link các ảnh thêm (đã bỏ dòng trống). */
  images: string[];
  price: number;
  /** 0 = không có giá gạch ngang. */
  display: number;
  option: string;
  specs: [string, string][];
  variants: { name: string; price: string; display: string; qty: string }[];
};

/** Một biến thể như BE trả cho admin (snake_case). */
interface IVariantResponse {
  id: number;
  name: string;
  price: number;
  display_price: number | null;
  stock: number;
  sold: number;
  is_active: boolean;
}

/** Một sản phẩm như BE trả cho admin. */
interface IProductResponse {
  id: number;
  name: string;
  description: string;
  image_url: string | null;
  images: string[];
  default_price: number;
  display_price: number | null;
  option_label: string;
  tag: ProductTag | null;
  total_sold: number;
  view_count: number;
  is_active: boolean;
  updated_at: string;
  variants: IVariantResponse[];
}

/** Một đơn như BE trả cho admin. */
interface IOrderResponse {
  code: string;
  status: OrderStatus;
  items: { product_name: string; variant_name: string; unit_price: number; quantity: number }[];
  shipping_fee: number;
  total: number;
  delivery_info: { full_name: string; phone: string; address: string; note: string };
  expires_at: string;
  paid_at: string | null;
  approved_at: string | null;
  shipped_at: string | null;
  shipping_note: string | null;
  delivered_at: string | null;
  completed_at: string | null;
  cancelled_at: string | null;
  cancelled_by: Order["cancelledBy"];
  cancel_reason: string | null;
  refunded_at: string | null;
  refund_note: string | null;
  created_at: string;
}

/** Một trang danh sách BE trả. */
interface IPage<T> {
  items: T[];
  total: number;
}

// Mức BE cho phép mỗi trang; đọc hết danh sách bằng các trang tối đa.
const MAX_PAGE_SIZE = 100;

// Đọc hết mọi trang của một danh sách commerce rồi gộp lại (màn CMS đang lọc, đếm ở trình duyệt).
async function fetchAllPages<T>(path: string, query: Query = {}): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const result = await commerce.get<IPage<T>>(path, { ...query, page, limit: MAX_PAGE_SIZE });
    items.push(...result.items);
    if (items.length >= result.total || result.items.length === 0) return items;
  }
}

// Đổi biến thể BE sang kiểu của màn; không có giá gạch ngang thì hiển thị bằng giá bán.
const toVariant = (v: IVariantResponse): ProductVariant => ({
  id: v.id,
  name: v.name,
  qty: v.stock,
  price: v.price,
  display: v.display_price ?? v.price,
  sold: v.sold,
  active: v.is_active,
});

// Đổi sản phẩm BE sang kiểu của màn.
const toProduct = (p: IProductResponse): Product => ({
  id: p.id,
  name: p.name,
  description: p.description,
  imageUrl: p.image_url,
  images: p.images,
  price: p.default_price,
  display: p.display_price ?? p.default_price,
  sold: p.total_sold,
  views: p.view_count,
  active: p.is_active,
  tag: p.tag,
  optionLabel: p.option_label,
  updated: toLocalDateTime(p.updated_at),
  variants: p.variants.map(toVariant),
});

// Đổi đơn BE sang kiểu của màn (giờ địa phương).
const toOrder = (o: IOrderResponse): Order => ({
  code: o.code,
  customer: o.delivery_info.full_name,
  phone: o.delivery_info.phone,
  address: o.delivery_info.address,
  deliveryNote: o.delivery_info.note,
  items: o.items.map((i) => ({ name: `${i.product_name} · ${i.variant_name}`, qty: i.quantity, price: i.unit_price })),
  ship: o.shipping_fee,
  total: o.total,
  status: o.status,
  created: toLocalDateTime(o.created_at),
  expiresAt: toLocalDateTime(o.expires_at),
  paidAt: toLocalDateTimeOrNull(o.paid_at),
  approvedAt: toLocalDateTimeOrNull(o.approved_at),
  shippedAt: toLocalDateTimeOrNull(o.shipped_at),
  shippingNote: o.shipping_note ?? "",
  deliveredAt: toLocalDateTimeOrNull(o.delivered_at),
  completedAt: toLocalDateTimeOrNull(o.completed_at),
  cancelledAt: toLocalDateTimeOrNull(o.cancelled_at),
  cancelledBy: o.cancelled_by,
  reason: o.cancel_reason ?? "",
  refundedAt: toLocalDateTimeOrNull(o.refunded_at),
  refundNote: o.refund_note ?? "",
});

/** Link ảnh hợp lệ: bắt đầu http(s)://, không có khoảng trắng, tối đa 500 ký tự (giới hạn của BE). Rỗng thì coi là không có. */
export const isImageLink = (s: string) => s.trim() === "" || (/^https?:\/\/\S+$/.test(s.trim()) && s.trim().length <= 500);

/** Số ảnh tối đa trong thư viện ảnh của một sản phẩm (giới hạn của BE). */
export const MAX_PRODUCT_IMAGES = 10;

// Ô tiền của form: chuỗi rỗng là không gửi (BE lấy giá mặc định / không có giá gạch ngang).
const optionalMoney = (s: string) => (s.trim() === "" ? undefined : Number(s));

/** Mọi sản phẩm (cả ngừng bán), sửa gần nhất trước. */
export const listProducts = () => fetchAllPages<IProductResponse>("/admin/products").then((items) => items.map(toProduct));

export const getProduct = (id: number) => commerce.get<IProductResponse>(`/admin/products/${id}`).then(toProduct);

/** `active: false` ngừng bán cả sản phẩm (biến thể giữ công tắc riêng). display 0 = bỏ giá gạch ngang. */
export const updateProduct = (id: number, input: { name: string; price: number; display: number; active: boolean; imageUrl: string; images: string[] }) =>
  commerce.patch(`/admin/products/${id}`, {
    name: input.name,
    // "" = gỡ ảnh bìa (BE nhận null).
    image_url: input.imageUrl.trim() || null,
    images: input.images,
    default_price: input.price,
    display_price: input.display > 0 ? input.display : null,
    is_active: input.active,
  });

/** Thêm biến thể; tên trùng biến thể đang có thì 409 VARIANT_NAME_EXISTS. */
export const addVariant = (id: number, input: { name: string; price: number; qty: number }) =>
  commerce.post(`/admin/products/${id}/variants`, { name: input.name, price: input.price > 0 ? input.price : undefined, stock: input.qty });

/** Sửa tồn kho (đặt lại số mới), giá, đang bán của một biến thể. */
export const updateVariant = (variantId: number, input: { qty: number; price: number; active: boolean }) =>
  commerce.patch(`/admin/variants/${variantId}`, { stock: input.qty, price: input.price, is_active: input.active });

/** Biến thể đã bán thì 409 VARIANT_SOLD (ngừng bán thay vì xóa). */
export const deleteVariant = (variantId: number) => commerce.del(`/admin/variants/${variantId}`);

/** Tạo sản phẩm cùng mọi biến thể trong một lần (BE làm trong một transaction: lỗi thì không tạo gì). */
export const createProduct = (input: NewProductInput) =>
  commerce
    .post<IProductResponse>("/admin/products", {
      name: input.name,
      description: input.description,
      image_url: input.imageUrl.trim() || null,
      images: input.images,
      default_price: input.price,
      display_price: input.display > 0 ? input.display : null,
      option_label: input.option || undefined,
      specs: input.specs.map(([label, value]) => ({ label, value })).filter((s) => s.value.trim() !== ""),
      variants: input.variants.map((v) => ({
        name: v.name,
        price: optionalMoney(v.price),
        display_price: optionalMoney(v.display) ?? null,
        stock: Number(v.qty),
      })),
    })
    .then(toProduct);

/** Mọi đơn, mới nhất trước. */
export const listOrders = () => fetchAllPages<IOrderResponse>("/admin/orders").then((items) => items.map(toOrder));

export const getOrder = (code: string) => commerce.get<IOrderResponse>(`/admin/orders/${encodeURIComponent(code)}`).then(toOrder);

/** Bước xử lý đơn trên CMS; note: mã vận đơn (ship), lý do (cancel, bắt buộc), mã giao dịch hoàn (refund, bắt buộc). */
export type OrderAction = "approve" | "ship" | "deliver" | "complete" | "cancel" | "refund";

/** Chuyển đơn sang bước kế; sai trạng thái thì 409 ORDER_STATUS_INVALID. */
export const runOrderAction = (code: string, action: OrderAction, note?: string) =>
  commerce.post<IOrderResponse>(`/admin/orders/${encodeURIComponent(code)}/${action}`, note ? { note } : {}).then(toOrder);
