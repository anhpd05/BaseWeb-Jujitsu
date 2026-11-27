"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Badge, Tabs } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { useAddVariant, useDeleteVariant, useOrder, useProduct, useUpdateProduct, useUpdateVariant } from "../hooks";
import { gatewayName, LOW_STOCK, money, orderStatus, paymentStatus, productTag } from "../model";
import { AdminDetail, AdminDetailError, ConfirmActionDialog, SchemaFormModal, type ConfirmAction, type SchemaField } from "@/components/patterns";

const addVariantFields: SchemaField[] = [
  { key: "name", label: "Tên biến thể", required: true },
  { key: "price", label: "Giá", type: "number", min: 0 },
  { key: "qty", label: "Số lượng", type: "number", min: 0 },
];
const num = (v: unknown) => (v === "" || v == null ? 0 : +(v as string));
type Form = {
  title: string;
  eyebrow?: string;
  fields: SchemaField[];
  run: (v: Record<string, string | boolean | null>) => void;
  loading?: boolean;
};

/** Shared open/close state for the one form dialog a detail page can show. */
function useForm() {
  const [form, setForm] = useState<Form | null>(null);
  const node = form && <SchemaFormModal title={form.title} eyebrow={form.eyebrow} fields={form.fields} loading={form.loading} onClose={() => setForm(null)} onSubmit={(v) => form.run(v)} />;
  return { open: setForm, close: () => setForm(null), node };
}

type VariantFilter = "all" | "active" | "low" | "out";
const FILTER_LABEL: Record<VariantFilter, string> = { all: "Tất cả", active: "Đang bán", low: "Sắp hết", out: "Hết hàng" };

export function ProductDetail({ id }: { id: number }) {
  const router = useRouter();
  const { data: p, isError, refetch } = useProduct(id);
  const update = useUpdateProduct();
  const add = useAddVariant();
  const upd = useUpdateVariant();
  const del = useDeleteVariant();
  const [filter, setFilter] = useState<VariantFilter>("all");
  const [confirm, setConfirm] = useState<ConfirmAction | null>(null);
  const f = useForm();
  const toList = () => router.push("/admin/cmsProducts");
  if (isError) return <AdminDetailError backLabel="Sản phẩm" onBack={toList} eyebrow={`Sản phẩm #${id}`} title="Chi tiết sản phẩm" onRetry={() => refetch()} />;
  if (!p) return null;
  const vs = p.variants.filter((v) => filter === "all" || (filter === "active" ? v.active : filter === "low" ? v.qty > 0 && v.qty < LOW_STOCK : v.qty === 0));
  const openAdd = () =>
    f.open({
      title: "Thêm biến thể",
      eyebrow: p.name,
      fields: addVariantFields,
      run: (o) => add.mutate({ id: p.id, input: { name: o.name as string, price: num(o.price), qty: num(o.qty) } }, { onSuccess: f.close }),
    });
  const tag = productTag(p.tag);
  return (
    <>
      <AdminDetail
        backLabel="Sản phẩm"
        onBack={toList}
        eyebrow={`Sản phẩm #${p.id}`}
        title={p.name}
        stats={[
          ["Tổng tồn", p.variants.reduce((n, v) => n + v.qty, 0), "ink"],
          ["Biến thể", p.variants.length, "blue"],
          ["Sắp hết", p.variants.filter((v) => v.qty > 0 && v.qty < LOW_STOCK).length, "amber"],
          ["Hết hàng", p.variants.filter((v) => v.qty === 0).length, "red"],
        ]}
        sections={[
          {
            title: "Thông tin sản phẩm",
            items: [
              ["Giá mặc định", money(p.price)],
              ["Giá hiển thị", money(p.display)],
              ["Trạng thái", p.active ? <Badge tone="ok">Đang bán</Badge> : <Badge tone="neutral">Ngừng bán</Badge>],
              ["Nhãn", tag ? <Badge tone={tag.tone}>{tag.label}</Badge> : "—"],
              ["Đánh giá", p.rating.toLocaleString("vi-VN", { minimumFractionDigits: 1 })],
              ["Đã bán", String(p.sold)],
              ["Lượt xem", p.views.toLocaleString("vi-VN")],
              ["Cập nhật", formatDate(p.updated)],
            ],
          },
        ]}
        tables={[
          {
            title: "Biến thể",
            cols: ["Biến thể", { label: "Giá", r: true }, { label: "Tồn", r: true }, { label: "Đã bán", r: true }, "Trạng thái"],
            emptyText: p.variants.length ? `Không có biến thể thuộc nhóm “${FILTER_LABEL[filter]}”.` : "Sản phẩm chưa có biến thể.",
            emptyAction: p.variants.length ? { label: "Xóa bộ lọc", onClick: () => setFilter("all") } : { label: "Thêm biến thể", onClick: openAdd },
            filterTabs: (
              <Tabs
                value={filter}
                onChange={setFilter}
                items={(Object.keys(FILTER_LABEL) as VariantFilter[]).map((value) => ({ value, label: FILTER_LABEL[value] }))}
              />
            ),
            rows: vs.map((v) => ({
              key: v.name,
              cells: [
                v.name,
                { t: money(v.price), s: `Hiển thị ${money(v.display)}` },
                { t: String(v.qty), num: true, badge: v.qty === 0 ? { label: "Hết hàng", tone: "red" } : v.qty < LOW_STOCK ? { label: "Sắp hết", tone: "pending" } : undefined },
                { t: String(v.sold), num: true },
                { badge: v.active ? { label: "Đang bán", tone: "ok" } : { label: "Ngừng bán", tone: "neutral" } },
              ],
              deleteLabel: `Xóa biến thể ${v.name}`,
              onDelete: () =>
                setConfirm({
                  title: "Xóa biến thể",
                  eyebrow: `${p.name} · ${v.name}`,
                  body: v.sold > 0 ? `Biến thể ${v.name} đã bán ${v.sold} sản phẩm nên hệ thống sẽ không cho xóa.` : `Xóa biến thể ${v.name} khỏi sản phẩm “${p.name}”. Thao tác không hoàn tác.`,
                  ok: "Xóa biến thể",
                  run: () => del.mutate({ id: p.id, name: v.name }),
                }),
              onClick: () =>
                f.open({
                  title: `Sửa biến thể ${v.name}`,
                  eyebrow: p.name,
                  fields: [
                    { key: "qty", label: "Số lượng", type: "number", min: 0, value: v.qty },
                    { key: "price", label: "Giá", type: "number", min: 0, value: v.price },
                    { key: "active", label: "Đang bán", type: "switch", value: v.active },
                  ],
                  run: (o) => upd.mutate({ id: p.id, name: v.name, input: { qty: num(o.qty), price: num(o.price), active: !!o.active } }, { onSuccess: f.close }),
                }),
            })),
          },
        ]}
        actions={[
          { label: "Thêm biến thể", onClick: openAdd },
          {
            label: "Sửa sản phẩm",
            primary: true,
            onClick: () =>
              f.open({
                title: "Sửa sản phẩm",
                eyebrow: `Sản phẩm #${p.id}`,
                fields: [
                  { key: "name", label: "Tên", value: p.name, required: true },
                  { key: "price", label: "Giá mặc định", type: "number", min: 0, value: p.price },
                  { key: "display", label: "Giá hiển thị", type: "number", min: 0, value: p.display },
                  { key: "active", label: "Đang bán", type: "switch", value: p.active },
                ],
                run: (o) => update.mutate({ id: p.id, input: { name: o.name as string, price: num(o.price), display: num(o.display), active: !!o.active } }, { onSuccess: f.close }),
              }),
          },
        ]}
      />
      {f.node}
      <ConfirmActionDialog c={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}

export function OrderDetail({ code }: { code: string }) {
  const router = useRouter();
  const { data: o, isError, refetch } = useOrder(code);
  const toList = () => router.push("/admin/cmsOrders");
  if (isError) return <AdminDetailError backLabel="Đơn hàng" onBack={toList} eyebrow="Cửa hàng · Đơn hàng" title="Chi tiết đơn hàng" onRetry={() => refetch()} />;
  if (!o) return null;
  const st = orderStatus(o.status);
  const items: [string, ReactNode][] = [
    ["Cổng thanh toán", gatewayName(o.payment)],
    ["Trạng thái", <Badge key="st" tone={st.tone}>{paymentStatus(o.status)}</Badge>],
    ["Mã giao dịch", o.txnRef || "—"],
  ];
  if (o.reason) items.push(["Ghi chú đơn", o.reason]);
  return (
    <AdminDetail
      backLabel="Đơn hàng"
      onBack={toList}
      eyebrow={`Đơn hàng · ${st.label}`}
      title={o.code}
      bandKind="money"
      stats={[
        ["Tiền hàng", money(o.total - o.ship), "ink"],
        ["Phí vận chuyển", money(o.ship), "blue"],
        ["Tổng thanh toán", money(o.total), "green"],
      ]}
      sections={[
        {
          title: "Khách hàng",
          items: [
            ["Tên", o.customer],
            ["Điện thoại", o.phone],
            ["Địa chỉ giao hàng", o.address],
          ],
        },
        { title: "Thanh toán", items },
      ]}
      tables={[
        {
          title: "Sản phẩm",
          cols: ["Sản phẩm", { label: "Số lượng", r: true }, { label: "Đơn giá", r: true }, { label: "Thành tiền", r: true }],
          rows: o.items.map((i, k) => ({
            key: k,
            cells: [i.name, { t: String(i.qty), num: true }, money(i.price), money(i.qty * i.price)],
          })),
        },
      ]}
    />
  );
}
