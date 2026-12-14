import { beforeEach, describe, expect, it, vi } from "vitest";

const http = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn(), del: vi.fn() }));
vi.mock("@/lib/http", () => ({ commerce: http }));

import { toLocalDateTime } from "../competition/wire";
import * as shop from "./shop";

beforeEach(() => vi.clearAllMocks());

const variant = { id: 11, name: "Size M", price: 200000, display_price: null, stock: 5, sold: 2, is_active: true };
const product = {
  id: 1,
  name: "Áo võ",
  description: "",
  image_url: null,
  images: [],
  default_price: 200000,
  display_price: 250000,
  option_label: "Size",
  tag: "HOT",
  total_sold: 2,
  view_count: 30,
  is_active: true,
  updated_at: "2026-12-01T03:00:00Z",
  variants: [variant],
};
const order = {
  code: "DH001",
  status: "PAID",
  items: [{ product_name: "Áo võ", variant_name: "Size M", unit_price: 200000, quantity: 2 }],
  shipping_fee: 30000,
  total: 430000,
  delivery_info: { full_name: "Lan", phone: "0900", address: "Hà Nội", note: "" },
  expires_at: "2026-12-01T04:00:00Z",
  paid_at: "2026-12-01T03:10:00Z",
  approved_at: null,
  shipped_at: null,
  shipping_note: null,
  delivered_at: null,
  completed_at: null,
  cancelled_at: null,
  cancelled_by: null,
  cancel_reason: null,
  refunded_at: null,
  refund_note: null,
  created_at: "2026-12-01T03:00:00Z",
};

describe("isImageLink", () => {
  it.each([
    ["", true],
    ["https://cdn.example.com/a.jpg", true],
    ["http://x.vn/a.png", true],
    ["ftp://x.vn/a.png", false],
    ["https://x.vn/a b.png", false],
    [`https://x.vn/${"a".repeat(500)}`, false],
  ])("%j → %s", (link, ok) => expect(shop.isImageLink(link)).toBe(ok));
});

describe("sản phẩm", () => {
  it("listProducts đọc hết các trang rồi đổi sang kiểu của màn", async () => {
    http.get.mockResolvedValueOnce({ items: [product], total: 2 }).mockResolvedValueOnce({ items: [{ ...product, id: 2 }], total: 2 });
    const list = await shop.listProducts();
    expect(http.get.mock.calls.map(([, q]) => q.page)).toEqual([1, 2]);
    expect(list.map((p) => p.id)).toEqual([1, 2]);
    expect(list[0]).toMatchObject({ price: 200000, display: 250000, sold: 2, views: 30, tag: "HOT", updated: toLocalDateTime(product.updated_at) });
    // Biến thể không có giá gạch ngang thì hiển thị bằng giá bán.
    expect(list[0].variants[0]).toEqual({ id: 11, name: "Size M", qty: 5, price: 200000, display: 200000, sold: 2, active: true });
  });

  it("dừng đọc khi một trang rỗng dù total còn lớn", async () => {
    http.get.mockResolvedValueOnce({ items: [], total: 9 });
    expect(await shop.listProducts()).toEqual([]);
    expect(http.get).toHaveBeenCalledTimes(1);
  });

  it("updateProduct: ảnh rỗng gửi null, display 0 bỏ giá gạch ngang", async () => {
    await shop.updateProduct(1, { name: "Áo", price: 100, display: 0, active: false, imageUrl: "  ", images: [] });
    expect(http.patch).toHaveBeenCalledWith("/admin/products/1", { name: "Áo", image_url: null, images: [], default_price: 100, display_price: null, is_active: false });
  });

  it("createProduct bỏ thông số trống, ô giá trống thì không gửi", async () => {
    http.post.mockResolvedValueOnce(product);
    await shop.createProduct({
      name: "Áo",
      description: "",
      imageUrl: "https://x.vn/a.jpg",
      images: [],
      price: 200000,
      display: 250000,
      option: "",
      specs: [
        ["Chất liệu", "Cotton"],
        ["Xuất xứ", " "],
      ],
      variants: [{ name: "M", price: "", display: "", qty: "3" }],
    });
    expect(http.post).toHaveBeenCalledWith("/admin/products", {
      name: "Áo",
      description: "",
      image_url: "https://x.vn/a.jpg",
      images: [],
      default_price: 200000,
      display_price: 250000,
      option_label: undefined,
      specs: [{ label: "Chất liệu", value: "Cotton" }],
      variants: [{ name: "M", price: undefined, display_price: null, stock: 3 }],
    });
  });

  it("biến thể: thêm (giá 0 thì dùng giá mặc định), sửa, xóa", async () => {
    await shop.addVariant(1, { name: "L", price: 0, qty: 4 });
    await shop.updateVariant(11, { qty: 9, price: 210000, active: false });
    await shop.deleteVariant(11);
    expect(http.post).toHaveBeenCalledWith("/admin/products/1/variants", { name: "L", price: undefined, stock: 4 });
    expect(http.patch).toHaveBeenCalledWith("/admin/variants/11", { stock: 9, price: 210000, is_active: false });
    expect(http.del).toHaveBeenCalledWith("/admin/variants/11");
  });
});

describe("đơn hàng", () => {
  it("getOrder ghép tên món, đổi giờ, trường null thành chuỗi rỗng", async () => {
    http.get.mockResolvedValueOnce(order);
    const o = await shop.getOrder("DH 1");
    expect(http.get).toHaveBeenCalledWith("/admin/orders/DH%201");
    expect(o).toMatchObject({
      customer: "Lan",
      items: [{ name: "Áo võ · Size M", qty: 2, price: 200000 }],
      ship: 30000,
      paidAt: toLocalDateTime(order.paid_at),
      approvedAt: null,
      shippingNote: "",
      reason: "",
      refundNote: "",
    });
  });

  it("runOrderAction gửi ghi chú khi có, không có thì body rỗng", async () => {
    http.post.mockResolvedValue(order);
    await shop.runOrderAction("DH001", "cancel", "Hết hàng");
    await shop.runOrderAction("DH001", "approve");
    expect(http.post.mock.calls).toEqual([
      ["/admin/orders/DH001/cancel", { note: "Hết hàng" }],
      ["/admin/orders/DH001/approve", {}],
    ]);
  });
});
