import type { Order, Product } from "@/api/commerce/shop";
import { pad2 } from "@/lib/format";

// Data owned by commerce (commerce_db + redis-commerce): products, shop orders, payments. Orders follow saga 2:
// PENDING_PAYMENT → PAID when the SePay IPN (W1) confirms, → CANCELLED when it fails or the 10-minute hold expires.

export type CommerceStore = { products: Product[]; orders: Order[] };

let store: CommerceStore | null = null;

export function getCommerceStore(): CommerceStore {
  if (store) return store;
  const products: Product[] = (
    [
      ["Võ phục Gi trắng thi đấu", 1250000, 1450000, 4.8, 312, 5400, true, "hot"],
      ["Đai màu tập luyện", 120000, 150000, 4.6, 980, 8800, true, "popular"],
      ["Găng tập kỹ thuật 4oz", 690000, 790000, 4.4, 154, 2100, true, "new"],
      ["Rashguard tay dài", 450000, 520000, 4.7, 233, 3100, true, ""],
      ["Bảo hộ răng", 90000, 110000, 4.2, 410, 1900, false, ""],
      ["Túi đựng võ phục", 350000, 390000, 4.5, 67, 900, true, "new"],
    ] as const
  ).map(([name, price, display, rating, sold, views, active, tag], i) => ({
    id: 601 + i,
    name,
    price,
    display,
    rating,
    sold,
    views,
    active,
    tag,
    updated: `2026-10-${pad2(2 + i)}`,
    variants: ["S", "M", "L"].map((v, j) => ({
      name: v,
      qty: [0, 4, 23][(i + j) % 3],
      price,
      display,
      sold: ((sold / 3) | 0) - j * 3,
      active: !(i === 4 && j === 2),
    })),
  }));
  // Docs saga 2: a shop order is only PENDING_PAYMENT → PAID (IPN ok) or → CANCELLED (IPN failed / 10-minute hold expired).
  const ST = ["PENDING_PAYMENT", "PAID", "CANCELLED", "PAID", "PAID", "PENDING_PAYMENT", "PAID", "CANCELLED", "PAID", "PAID", "CANCELLED", "PAID"];
  const REASON: Record<string, string> = {
    CANCELLED: "Hết hạn giữ hàng 10 phút hoặc IPN SePay báo thất bại",
  };
  const orders: Order[] = ST.map((st, i) => {
    const items = [
      {
        name: products[i % 6].name,
        qty: 1 + (i % 2),
        price: products[i % 6].price,
      },
    ];
    const ship = 30000;
    return {
      code: `DH${260100 + i * 7}`,
      customer: `Khách hàng ${String.fromCharCode(65 + i)}`,
      phone: `09xx xxx ${pad2(10 + i)}0`,
      items,
      ship,
      payment: "SEPAY",
      txnRef: st === "PENDING_PAYMENT" || st === "CANCELLED" ? "" : `SP${14000000 + i * 137}`,
      address: `Địa chỉ minh họa số ${i + 1}`,
      status: st,
      created: `2026-10-${pad2(1 + i)}T${pad2(8 + i)}:${pad2(10 + i * 3)}`,
      reason: REASON[st] ?? "",
      total: items.reduce((n, x) => n + x.qty * x.price, 0) + ship,
    };
  });
  store = { products, orders };
  return store;
}
