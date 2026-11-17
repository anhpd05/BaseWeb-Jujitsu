import type { NewProductInput, Product } from "@/api/commerce/shop";
import { HttpError, route, type Route } from "../http";
import { getCommerceStore } from "./store";

// commerce behind the gateway: products and shop orders. Orders are read-only here — only the payment saga
// (SePay IPN W1, the 10-minute hold job, reconciliation every 15 minutes) moves their status.

const product = (id: number): Product => {
  const p = getCommerceStore().products.find((x) => x.id === id);
  if (!p) throw new HttpError("Không tìm thấy sản phẩm.", 404);
  return p;
};

const variant = (p: Product, name: string) => {
  const v = p.variants.find((x) => x.name === name);
  if (!v) throw new HttpError("Không tìm thấy biến thể.", 404);
  return v;
};

function createProduct(input: NewProductInput) {
  if (!input.name.trim() || !input.price) throw new HttpError("Nhập tên dòng và giá mặc định.");
  const created = input.variants.filter((v) => v.name && v.qty);
  const failed = input.variants
    .map((v, i) => ({ v, i }))
    .filter(({ v }) => !v.name || !v.qty)
    .map(({ v, i }) => `${v.name || `Biến thể ${i + 1}`} — thiếu tên hoặc số lượng, chưa tạo`);
  const { products } = getCommerceStore();
  products.unshift({
    id: 650 + products.length,
    name: input.name,
    price: input.price,
    display: input.display || input.price,
    rating: 0,
    sold: 0,
    views: 0,
    active: true,
    tag: "",
    updated: "2026-11-15",
    variants: created.map((v) => ({
      name: v.name,
      qty: +v.qty || 0,
      price: +v.price || input.price,
      display: +v.display || input.display || input.price,
      sold: 0,
      active: true,
    })),
  });
  return { parent: input.name, created: created.map((v) => v.name), failed };
}

export const commerceRoutes: Route[] = [
  route("GET /products", () => getCommerceStore().products),
  route("POST /products", ({ body }) => createProduct(body)),
  route("GET /products/:id", ({ params }) => product(+params.id)),
  route("PATCH /products/:id", ({ params, body }) => void Object.assign(product(+params.id), body)),
  route("POST /products/:id/variants", ({ params, body }) => {
    const p = product(+params.id);
    p.variants.push({
      name: body.name,
      qty: body.qty,
      price: body.price || p.price,
      display: p.display,
      sold: 0,
      active: true,
    });
  }),
  route("PATCH /products/:id/variants/:name", ({ params, body }) => void Object.assign(variant(product(+params.id), params.name), body)),
  route("DELETE /products/:id/variants/:name", ({ params }) => {
    const p = product(+params.id);
    const v = variant(p, params.name);
    if (v.sold > 0) throw new HttpError(`Biến thể đã bán (${v.sold}) — không được xóa.`, 409, "VARIANT_SOLD");
    p.variants.splice(p.variants.indexOf(v), 1);
  }),
  route("GET /orders", () => getCommerceStore().orders),
  route("GET /orders/:code", ({ params }) => {
    const o = getCommerceStore().orders.find((x) => x.code === params.code);
    if (!o) throw new HttpError("Không tìm thấy đơn hàng.", 404);
    return o;
  }),
];
