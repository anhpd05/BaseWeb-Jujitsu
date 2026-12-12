"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Access } from "@/components/layout/Access";
import { Badge, Card, ConfirmDialog, LoadingState, PageHeader, Tabs } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/store/toast";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { hasPermission, PERMS } from "@/lib/permissions";
import { isImageLink, MAX_PRODUCT_IMAGES, type Order } from "@/api/commerce/shop";
import { useAddVariant, useDeleteVariant, useOrder, useOrderAction, useProduct, useUpdateProduct, useUpdateVariant } from "../hooks";
import { CANCELLED_BY_LABEL, LOW_STOCK, money, ORDER_STEPS, orderStatus, productTag, type OrderStep } from "../model";
import { AdminDetail, AdminDetailError, SchemaFormModal, type SchemaField } from "@/components/patterns";

const addVariantFields: SchemaField[] = [
  { key: "name", label: "Tên biến thể", required: true },
  { key: "price", label: "Giá (để trống = giá mặc định)", type: "number", min: 0 },
  { key: "qty", label: "Số lượng", type: "number", min: 0, required: true },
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

/** Một bước cần xác nhận: `run` gọi API và báo `done` khi xong (thành công hay lỗi) để đóng hộp thoại. */
type Confirm = { title: string; eyebrow: string; body: string; ok: string; danger?: boolean; run: (done: () => void) => void };

type VariantFilter = "all" | "active" | "low" | "out";
const FILTER_LABEL: Record<VariantFilter, string> = { all: "Tất cả", active: "Đang bán", low: "Sắp hết", out: "Hết hàng" };

/** Cửa hàng · Chi tiết sản phẩm: biến thể, tồn kho; nút sửa / thêm / xóa chỉ hiện khi tài khoản có quyền tương ứng. */
export function ProductDetail({ id }: { id: number }) {
  const router = useRouter();
  const { user } = useAuth();
  const { data: p, isError, refetch } = useProduct(id);
  const update = useUpdateProduct();
  const toast = useToast();
  const add = useAddVariant();
  const upd = useUpdateVariant();
  const del = useDeleteVariant();
  const [filter, setFilter] = useState<VariantFilter>("all");
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const f = useForm();
  const toList = () => router.push("/admin/cmsProducts");
  const canAddVariant = hasPermission(user, "PRODUCT_VARIANTS_CREATE");
  const canEditVariant = hasPermission(user, "PRODUCT_VARIANTS_UPDATE");
  const canDeleteVariant = hasPermission(user, "PRODUCT_VARIANTS_DELETE");
  const canEditProduct = hasPermission(user, "PRODUCTS_UPDATE");
  if (isError || !(id > 0)) return <AdminDetailError backLabel="Sản phẩm" onBack={toList} eyebrow={`Cửa hàng · Sản phẩm #${id}`} title="Chi tiết sản phẩm" onRetry={() => refetch()} />;
  if (!p) {
    return (
      <Access perm={PERMS.PRODUCTS_DETAIL}>
        <PageHeader back={{ label: "Sản phẩm", onClick: toList }} eyebrow={`Cửa hàng · Sản phẩm #${id}`} title="Chi tiết sản phẩm" />
        <Card>
          <LoadingState />
        </Card>
      </Access>
    );
  }
  const vs = p.variants.filter((v) => filter === "all" || (filter === "active" ? v.active : filter === "low" ? v.qty > 0 && v.qty < LOW_STOCK : v.qty === 0));
  const openAdd = () =>
    f.open({
      title: "Thêm biến thể",
      eyebrow: p.name,
      fields: addVariantFields,
      run: (o) => add.mutate({ id: p.id, input: { name: o.name as string, price: num(o.price), qty: num(o.qty) } }, { onSuccess: f.close }),
    });
  const tag = productTag(p.tag);
  const actions = [
    ...(canAddVariant ? [{ label: "Thêm biến thể", onClick: openAdd }] : []),
    ...(canEditProduct
      ? [
          {
            label: "Sửa sản phẩm",
            primary: true,
            onClick: () =>
              f.open({
                title: "Sửa sản phẩm",
                eyebrow: p.name,
                fields: [
                  { key: "name", label: "Tên", value: p.name, required: true },
                  { key: "imageUrl", label: "Ảnh bìa", type: "upload", uploadKind: "product", value: p.imageUrl },
                  { key: "images", label: `Ảnh thêm (tối đa ${MAX_PRODUCT_IMAGES})`, type: "images", uploadKind: "product", max: MAX_PRODUCT_IMAGES, value: p.images.join("\n") },
                  { key: "price", label: "Giá mặc định", type: "number", min: 0, value: p.price },
                  { key: "display", label: "Giá gạch ngang (0 = không giảm giá)", type: "number", min: 0, value: p.display > p.price ? p.display : 0 },
                  { key: "active", label: "Đang bán", type: "switch", value: p.active },
                ],
                run: (o) => {
                  const imageUrl = ((o.imageUrl as string) ?? "").trim();
                  const images = ((o.images as string) ?? "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
                  if (!isImageLink(imageUrl) || images.some((x) => !isImageLink(x)) || images.length > MAX_PRODUCT_IMAGES) {
                    return toast(`Link ảnh phải bắt đầu bằng http:// hoặc https://, tối đa ${MAX_PRODUCT_IMAGES} ảnh thêm.`, "err");
                  }
                  update.mutate({ id: p.id, input: { name: o.name as string, price: num(o.price), display: num(o.display), active: !!o.active, imageUrl, images } }, { onSuccess: f.close });
                },
              }),
          },
        ]
      : []),
  ];
  return (
    <>
      <AdminDetail
        backLabel="Sản phẩm"
        onBack={toList}
        eyebrow={`Cửa hàng · Sản phẩm #${p.id}`}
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
              [
                "Ảnh bìa",
                p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- link ảnh do BTC dán, domain bất kỳ nên không dùng next/image
                  <img className="adm-thumb is-lg" src={p.imageUrl} alt={p.name} />
                ) : (
                  "Chưa có ảnh"
                ),
              ],
              ["Ảnh thêm", p.images.length ? `${p.images.length} ảnh` : "—"],
              ["Giá mặc định", money(p.price)],
              ["Giá gạch ngang", p.display > p.price ? money(p.display) : "—"],
              ["Trạng thái", p.active ? <Badge tone="ok">Đang bán</Badge> : <Badge tone="neutral">Ngừng bán</Badge>],
              ["Nhãn", tag ? <Badge tone={tag.tone}>{tag.label}</Badge> : "—"],
              ["Tên nhóm biến thể", p.optionLabel],
              ["Đã bán", String(p.sold)],
              ["Lượt xem", formatNumber(p.views)],
              ["Cập nhật", formatDate(p.updated)],
            ],
          },
        ]}
        tables={[
          {
            title: "Biến thể",
            cols: ["Biến thể", { label: "Giá", r: true }, { label: "Tồn", r: true }, { label: "Đã bán", r: true }, "Trạng thái"],
            emptyText: p.variants.length ? `Không có biến thể thuộc nhóm “${FILTER_LABEL[filter]}”.` : "Sản phẩm chưa có biến thể.",
            emptyAction: p.variants.length ? { label: "Xóa bộ lọc", onClick: () => setFilter("all") } : canAddVariant ? { label: "Thêm biến thể", onClick: openAdd } : undefined,
            filterTabs: <Tabs value={filter} onChange={setFilter} items={(Object.keys(FILTER_LABEL) as VariantFilter[]).map((value) => ({ value, label: FILTER_LABEL[value] }))} />,
            rows: vs.map((v) => ({
              key: v.id,
              cells: [
                v.name,
                { t: money(v.price), s: v.display > v.price ? `Gạch ${money(v.display)}` : undefined },
                { t: String(v.qty), num: true, badge: v.qty === 0 ? { label: "Hết hàng", tone: "red" } : v.qty < LOW_STOCK ? { label: "Sắp hết", tone: "pending" } : undefined },
                { t: String(v.sold), num: true },
                { badge: v.active ? { label: "Đang bán", tone: "ok" } : { label: "Ngừng bán", tone: "neutral" } },
              ],
              deleteLabel: `Xóa biến thể ${v.name}`,
              onDelete: canDeleteVariant
                ? () =>
                    setConfirm({
                      title: "Xóa biến thể",
                      eyebrow: `${p.name} · ${v.name}`,
                      body: v.sold > 0 ? `Biến thể ${v.name} đã bán ${v.sold} sản phẩm nên hệ thống sẽ không cho xóa — hãy tắt “Đang bán”.` : `Xóa biến thể ${v.name} khỏi sản phẩm “${p.name}”.`,
                      ok: "Xóa biến thể",
                      danger: true,
                      run: (done) => del.mutate(v.id, { onSettled: done }),
                    })
                : undefined,
              onClick: canEditVariant
                ? () =>
                    f.open({
                      title: "Sửa biến thể",
                      eyebrow: `${p.name} · ${v.name}`,
                      fields: [
                        { key: "qty", label: "Tồn kho (số mới)", type: "number", min: 0, value: v.qty },
                        { key: "price", label: "Giá", type: "number", min: 0, value: v.price },
                        { key: "active", label: "Đang bán", type: "switch", value: v.active },
                      ],
                      run: (o) => upd.mutate({ variantId: v.id, input: { qty: num(o.qty), price: num(o.price), active: !!o.active } }, { onSuccess: f.close }),
                    })
                : undefined,
            })),
          },
        ]}
        actions={actions}
      />
      {f.node}
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          eyebrow={confirm.eyebrow}
          body={[confirm.body]}
          confirmLabel={confirm.ok}
          danger={confirm.danger}
          loading={del.isPending}
          onConfirm={() => confirm.run(() => setConfirm(null))}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}

/** Cửa hàng · Chi tiết đơn: khách, tiền, mốc xử lý; nút bước kế tiếp theo trạng thái và quyền của tài khoản. */
export function OrderDetail({ code }: { code: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { data: o, isError, refetch } = useOrder(code);
  const run = useOrderAction();
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const f = useForm();
  const toList = () => router.push("/admin/cmsOrders");
  if (isError) return <AdminDetailError backLabel="Đơn hàng" onBack={toList} eyebrow="Cửa hàng · Đơn hàng" title="Chi tiết đơn hàng" onRetry={() => refetch()} />;
  if (!o) {
    return (
      <Access perm={PERMS.ORDERS_DETAIL}>
        <PageHeader back={{ label: "Đơn hàng", onClick: toList }} eyebrow="Cửa hàng · Đơn hàng" title={code} />
        <Card>
          <LoadingState />
        </Card>
      </Access>
    );
  }

  // Bấm một bước: cần ghi chú thì mở hộp nhập, cần xác nhận thì hỏi lại, còn lại chạy ngay.
  const startStep = (step: OrderStep) => {
    const exec = (note?: string) => run.mutate({ code: o.code, action: step.action, note }, { onSuccess: f.close });
    if (step.note) {
      f.open({
        title: step.label,
        eyebrow: `Đơn ${o.code}`,
        fields: [{ key: "note", label: step.note.label, type: "textarea", required: step.note.required }],
        run: (v) => exec(((v.note as string) ?? "").trim() || undefined),
      });
    } else if (step.confirm) {
      setConfirm({ title: step.label, eyebrow: `Đơn ${o.code}`, body: step.confirm, ok: step.label, run: (done) => run.mutate({ code: o.code, action: step.action }, { onSettled: done }) });
    } else exec();
  };
  const steps = ORDER_STEPS.filter((s) => s.from.includes(o.status) && hasPermission(user, s.perm));

  return (
    <>
      <AdminDetail
        backLabel="Đơn hàng"
        onBack={toList}
        eyebrow="Cửa hàng · Đơn hàng"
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
              ["Tên người nhận", o.customer],
              ["Điện thoại", o.phone],
              ["Địa chỉ giao hàng", o.address],
              ...(o.deliveryNote ? ([["Ghi chú của khách", o.deliveryNote]] as [string, ReactNode][]) : []),
            ],
          },
          { title: "Trạng thái", items: timeline(o) },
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
        actions={steps.map((s) => ({ label: s.label, primary: s.primary, onClick: () => startStep(s) }))}
      />
      {f.node}
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          eyebrow={confirm.eyebrow}
          body={[confirm.body]}
          confirmLabel={confirm.ok}
          danger={confirm.danger}
          loading={run.isPending}
          onConfirm={() => confirm.run(() => setConfirm(null))}
          onClose={() => setConfirm(null)}
        />
      )}
    </>
  );
}

// Các mốc của đơn theo thứ tự (chỉ mốc đã có), kèm badge trạng thái hiện tại.
function timeline(o: Order): [string, ReactNode][] {
  const st = orderStatus(o.status);
  const rows: [string, ReactNode][] = [
    ["Trạng thái", <Badge key="st" tone={st.tone}>{st.label}</Badge>],
    ["Đặt lúc", formatDateTime(o.created)],
  ];
  if (o.status === "PENDING_PAYMENT") rows.push(["Hạn thanh toán", formatDateTime(o.expiresAt)]);
  if (o.paidAt) rows.push(["Thanh toán (SePay)", formatDateTime(o.paidAt)]);
  if (o.approvedAt) rows.push(["Duyệt", formatDateTime(o.approvedAt)]);
  if (o.shippedAt) rows.push(["Giao cho vận chuyển", `${formatDateTime(o.shippedAt)}${o.shippingNote ? ` · ${o.shippingNote}` : ""}`]);
  if (o.deliveredAt) rows.push(["Đã giao", formatDateTime(o.deliveredAt)]);
  if (o.completedAt) rows.push(["Hoàn tất", formatDateTime(o.completedAt)]);
  if (o.cancelledAt) rows.push(["Hủy", `${formatDateTime(o.cancelledAt)}${o.cancelledBy ? ` · ${CANCELLED_BY_LABEL[o.cancelledBy]}` : ""}`]);
  if (o.reason) rows.push(["Lý do / ghi chú", o.reason]);
  if (o.refundedAt) rows.push(["Đã hoàn tiền", `${formatDateTime(o.refundedAt)}${o.refundNote ? ` · ${o.refundNote}` : ""}`]);
  return rows;
}
