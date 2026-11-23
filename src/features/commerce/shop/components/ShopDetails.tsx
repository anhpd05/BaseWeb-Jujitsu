"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Tabs } from "@/components/ui";
import { useAddVariant, useDeleteVariant, useOrder, useProduct, useUpdateProduct, useUpdateVariant } from "../hooks";
import { money, orderStatus, PAYMENT_NOTE, paymentStatus } from "../model";
import { AdminDetail } from "@/components/patterns";
import { SchemaFormModal, type SchemaField } from "@/components/patterns";

const addVariantFields: SchemaField[] = [
  { key: "name", label: "Tên", required: true },
  { key: "price", label: "Giá", type: "number" },
  { key: "qty", label: "Số lượng", type: "number" },
];
const num = (v: unknown) => (v === "" || v == null ? 0 : +(v as string));
type Form = {
  title: string;
  fields: SchemaField[];
  run: (v: Record<string, string | boolean | null>) => void;
  loading?: boolean;
};

/** Shared open/close state for the one form dialog a detail page can show. */
function useForm() {
  const [form, setForm] = useState<Form | null>(null);
  const node = form && <SchemaFormModal title={form.title} fields={form.fields} loading={form.loading} onClose={() => setForm(null)} onSubmit={(v) => form.run(v)} />;
  return { open: setForm, close: () => setForm(null), node };
}

export function ProductDetail({ id }: { id: number }) {
  const router = useRouter();
  const { data: p } = useProduct(id);
  const update = useUpdateProduct();
  const add = useAddVariant();
  const upd = useUpdateVariant();
  const del = useDeleteVariant();
  const [filter, setFilter] = useState<"all" | "active" | "low" | "out">("all");
  const f = useForm();
  if (!p) return null;
  const vs = p.variants.filter((v) => filter === "all" || (filter === "active" ? v.active : filter === "low" ? v.qty > 0 && v.qty < 5 : v.qty === 0));
  return (
    <>
      <AdminDetail
        backLabel="Sản phẩm"
        onBack={() => router.push("/admin/cmsProducts")}
        kanji="SẢN PHẨM"
        eyebrow={`Sản phẩm #${p.id}`}
        title={p.name}
        sections={[
          {
            title: "Dòng sản phẩm",
            items: [
              ["Giá mặc định", money(p.price)],
              ["Giá hiển thị", money(p.display)],
              ["Tuỳ chọn", "Size"],
              ["Thông số", "Chất liệu: cotton dày"],
            ],
          },
          {
            title: "Tồn kho",
            items: [
              ["SKU", String(p.variants.length)],
              ["Tổng tồn", String(p.variants.reduce((n, v) => n + v.qty, 0))],
              ["Hết hàng", String(p.variants.filter((v) => !v.qty).length)],
            ],
          },
        ]}
        tables={[
          {
            title: "Biến thể",
            cols: ["Biến thể", "Giá", "Tồn", "Đã bán", "Trạng thái", ""],
            empty: !vs.length,
            filterTabs: (
              <Tabs
                value={filter}
                onChange={setFilter}
                items={[
                  { value: "all", label: "Tất cả" },
                  { value: "active", label: "Đang bán" },
                  { value: "low", label: "Sắp hết" },
                  { value: "out", label: "Hết hàng" },
                ]}
              />
            ),
            rows: vs.map((v) => ({
              key: v.name,
              cells: [
                { t: v.name, img: true },
                { t: money(v.price), s: `Hiển thị ${money(v.display)}` },
                {
                  t: String(v.qty),
                  num: true,
                  badge: v.qty === 0 ? { label: "Hết hàng", tone: "red" } : v.qty < 5 ? { label: "Sắp hết", tone: "pending" } : undefined,
                },
                { t: String(v.sold), num: true },
                {
                  badge: v.active ? { label: "Active", tone: "ok" } : { label: "Inactive", tone: "neutral" },
                },
                "",
              ],
              onDelete: () => del.mutate({ id: p.id, name: v.name }),
              onClick: () =>
                f.open({
                  title: `Sửa biến thể ${v.name}`,
                  fields: [
                    {
                      key: "qty",
                      label: "Số lượng",
                      type: "number",
                      value: v.qty,
                    },
                    {
                      key: "price",
                      label: "Giá",
                      type: "number",
                      value: v.price,
                    },
                    {
                      key: "active",
                      label: "Đang bán",
                      type: "switch",
                      value: v.active,
                    },
                  ],
                  run: (o) =>
                    upd.mutate(
                      {
                        id: p.id,
                        name: v.name,
                        input: {
                          qty: num(o.qty),
                          price: num(o.price),
                          active: !!o.active,
                        },
                      },
                      { onSuccess: f.close },
                    ),
                }),
            })),
          },
        ]}
        actions={[
          {
            label: "Thêm biến thể",
            onClick: () =>
              f.open({
                title: "Thêm biến thể",
                fields: addVariantFields,
                run: (o) =>
                  add.mutate(
                    {
                      id: p.id,
                      input: {
                        name: o.name as string,
                        price: num(o.price),
                        qty: num(o.qty),
                      },
                    },
                    { onSuccess: f.close },
                  ),
              }),
          },
          {
            label: "Sửa dòng sản phẩm",
            onClick: () =>
              f.open({
                title: "Sửa dòng sản phẩm",
                fields: [
                  { key: "name", label: "Tên", value: p.name, required: true },
                  {
                    key: "price",
                    label: "Giá mặc định",
                    type: "number",
                    value: p.price,
                  },
                  {
                    key: "display",
                    label: "Giá hiển thị",
                    type: "number",
                    value: p.display,
                  },
                  { key: "active", label: "Đang bán", type: "switch", value: p.active },
                ],
                run: (o) =>
                  update.mutate(
                    {
                      id: p.id,
                      input: {
                        name: o.name as string,
                        price: num(o.price),
                        display: num(o.display),
                        active: !!o.active,
                      },
                    },
                    { onSuccess: f.close },
                  ),
              }),
          },
        ]}
      />
      {f.node}
    </>
  );
}

export function OrderDetail({ code }: { code: string }) {
  const router = useRouter();
  const { data: o } = useOrder(code);
  if (!o) return null;
  const items: [string, string][] = [
    ["Phương thức", o.payment],
    ["Trạng thái thanh toán", paymentStatus(o.status)],
    ["Mã giao dịch SePay", o.txnRef || "—"],
    ["Phí vận chuyển", money(o.ship)],
    ["Tổng", money(o.total)],
  ];
  if (o.reason) items.push(["Ghi chú đơn", o.reason]);
  items.push(["Lưu ý", PAYMENT_NOTE]);
  return (
    <AdminDetail
      backLabel="Đơn hàng"
      onBack={() => router.push("/admin/cmsOrders")}
      kanji="ĐƠN HÀNG"
      eyebrow={`Đơn hàng · ${orderStatus(o.status).label}`}
      title={o.code}
      sections={[
        {
          title: "Khách hàng",
          items: [
            ["Tên", o.customer],
            ["Liên hệ", o.phone],
            ["Địa chỉ giao hàng", o.address],
          ],
        },
        { title: "Thanh toán", items },
      ]}
      tables={[
        {
          title: "Sản phẩm",
          cols: ["Sản phẩm", "Số lượng", "Đơn giá", "Thành tiền"],
          rows: o.items.map((i, k) => ({
            key: k,
            cells: [{ t: i.name, img: true }, { t: String(i.qty), num: true }, money(i.price), money(i.qty * i.price)],
          })),
        },
      ]}
    />
  );
}
