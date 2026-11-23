// commerce · cửa hàng: sản phẩm, biến thể và đơn hàng (commerce_db). Trạng thái đơn chỉ commerce đổi theo saga 2:
// PENDING_PAYMENT → PAID khi SePay gửi IPN thành công (W1), → CANCELLED khi IPN báo lỗi hoặc hết 10 phút giữ hàng.
// Web quản trị chỉ xem đơn, không chuyển trạng thái.
import { commerce } from "@/api/gateway";

export type ProductVariant = {
  name: string;
  qty: number;
  price: number;
  display: number;
  sold: number;
  active: boolean;
};
export type Product = {
  id: number;
  name: string;
  price: number;
  display: number;
  rating: number;
  sold: number;
  views: number;
  active: boolean;
  tag: string;
  updated: string;
  variants: ProductVariant[];
};

export type Order = {
  code: string;
  customer: string;
  phone: string;
  items: { name: string; qty: number; price: number }[];
  ship: number;
  /** Payment gateway: SePay is the only one. */
  payment: "SEPAY";
  /** SePay transaction id recorded from the IPN — empty until commerce has it. UNIQUE (idempotency of W1). */
  txnRef: string;
  address: string;
  status: string;
  created: string;
  reason: string;
  total: number;
};

export type NewProductInput = {
  name: string;
  description: string;
  price: number;
  display: number;
  option: string;
  specs: [string, string][];
  variants: { name: string; price: string; display: string; qty: string }[];
};
export type NewProductResult = {
  parent: string;
  created: string[];
  failed: string[];
};

export const listProducts = () => commerce.get<Product[]>("/products");

export const getProduct = (id: number) => commerce.get<Product>(`/products/${id}`);

/** `active: false` takes the whole product line off sale (variants keep their own switch). */
export const updateProduct = (id: number, input: { name: string; price: number; display: number; active: boolean }) => commerce.patch(`/products/${id}`, input);

export const addVariant = (id: number, input: { name: string; price: number; qty: number }) => commerce.post(`/products/${id}/variants`, input);

export const updateVariant = (id: number, name: string, input: { qty: number; price: number; active: boolean }) =>
  commerce.patch(`/products/${id}/variants/${encodeURIComponent(name)}`, input);

/** Refused (409) for a variant that has sold. */
export const deleteVariant = (id: number, name: string) => commerce.del(`/products/${id}/variants/${encodeURIComponent(name)}`);

/** Creates the parent product, then each variant; a failing variant does not roll back the parent. */
export const createProduct = (input: NewProductInput) => commerce.post<NewProductResult>("/products", input);

export const listOrders = () => commerce.get<Order[]>("/orders");

export const getOrder = (code: string) => commerce.get<Order>(`/orders/${encodeURIComponent(code)}`);
