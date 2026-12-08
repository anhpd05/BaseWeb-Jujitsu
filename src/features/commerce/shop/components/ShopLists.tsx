"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Button, Tabs } from "@/components/ui";
import { useCan } from "@/context/AuthContext";
import { useToast } from "@/store/toast";
import { downloadCsv } from "@/lib/csv";
import { AdminList } from "@/components/patterns";
import { formatDate, formatDateTime } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { OrderStatus } from "@/api/commerce/shop";
import { useOrders, useProducts } from "../hooks";
import { CANCELLED_BY_LABEL, money, ORDER_STATUS, orderStatus, PRODUCT_TAG, productTag, REVENUE_STATUSES } from "../model";

/** Cửa hàng · Sản phẩm: danh mục, giá, tồn kho, trạng thái bán; người có PRODUCTS_CREATE thấy nút tạo. */
export function ProductsList() {
  const router = useRouter();
  const canCreate = useCan("PRODUCTS_CREATE");
  const { data: all = [], isLoading, isError, refetch } = useProducts();
  const [q, setQ] = useState("");
  const [act, setAct] = useState("all");
  const [tag, setTag] = useState("all");
  const key = q.trim().toLowerCase();
  const rows = all.filter((p) => (!key || p.name.toLowerCase().includes(key)) && (act === "all" || String(p.active) === act) && (tag === "all" || p.tag === tag));
  const filtered = !!key || act !== "all" || tag !== "all";
  return (
    <Access perm={PERMS.PRODUCTS_LIST}>
      <AdminList
        eyebrow="Cửa hàng · Sản phẩm"
        title="Sản phẩm"
        subtitle="Danh mục sản phẩm của cửa hàng: giá, tồn kho và trạng thái bán. Bấm vào dòng để xem biến thể và chỉnh sửa."
        addLabel="Tạo sản phẩm"
        onAdd={canCreate ? () => router.push("/admin/cmsProductNew") : undefined}
        search={{ value: q, onChange: setQ, label: "Tìm sản phẩm", placeholder: "Tên sản phẩm" }}
        filters={[
          {
            label: "Trạng thái",
            value: act,
            set: setAct,
            options: [
              ["all", "Mọi trạng thái"],
              ["true", "Đang bán"],
              ["false", "Ngừng bán"],
            ],
          },
          { label: "Nhãn", value: tag, set: setTag, options: [["all", "Mọi nhãn"], ...Object.entries(PRODUCT_TAG).map(([v, t]) => [v, t.label] as [string, string])] },
        ]}
        filtered={filtered}
        onReset={() => {
          setQ("");
          setAct("all");
          setTag("all");
        }}
        resetKey={`${key}|${act}|${tag}`}
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        stats={[
          ["Sản phẩm", all.length, "ink"],
          ["Đang bán", all.filter((p) => p.active).length, "green"],
          ["Đã bán", all.reduce((n, p) => n + p.sold, 0), "blue"],
          ["Lượt xem", all.reduce((n, p) => n + p.views, 0).toLocaleString("vi-VN"), "gold"],
        ]}
        cols={["Sản phẩm", { label: "Giá", r: true }, { label: "Đã bán", r: true }, { label: "Lượt xem", r: true }, { label: "Tồn kho", r: true }, "Trạng thái", { label: "Cập nhật", r: true }]}
        minWidth={960}
        rows={rows.map((p) => {
          const stock = p.variants.reduce((n, v) => n + v.qty, 0);
          const out = p.variants.filter((v) => v.qty === 0).length;
          const label = productTag(p.tag);
          return {
            key: p.id,
            cells: [
              {
                t: (
                  <span className="row" style={{ flexWrap: "nowrap", gap: 12 }}>
                    {p.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- link ảnh do BTC dán, domain bất kỳ nên không dùng next/image
                      <img src={p.imageUrl} alt="" width={40} height={40} style={{ objectFit: "cover", flexShrink: 0 }} />
                    ) : (
                      <span aria-hidden style={{ width: 40, height: 40, flexShrink: 0, background: "var(--raise)" }} />
                    )}
                    <span>{p.name}</span>
                  </span>
                ),
                s: `${p.variants.length} biến thể`,
              },
              { t: money(p.price), s: p.display > p.price ? `Gạch ${money(p.display)}` : undefined },
              { t: String(p.sold), num: true },
              { t: p.views.toLocaleString("vi-VN"), num: true },
              { t: stock.toLocaleString("vi-VN"), s: out ? `${out} biến thể hết hàng` : undefined },
              { badge: [p.active ? { label: "Đang bán", tone: "ok" as const } : { label: "Ngừng bán", tone: "neutral" as const }, ...(label ? [label] : [])] },
              formatDate(p.updated),
            ],
            onClick: () => router.push(`/admin/cmsProducts/${p.id}`),
          };
        })}
        emptyTitle="Chưa có sản phẩm"
        emptyHint="Tạo sản phẩm đầu tiên để cửa hàng bắt đầu bán."
      />
    </Access>
  );
}

/** Cửa hàng · Đơn hàng: lọc theo trạng thái, tìm theo mã / khách, xuất CSV; bấm dòng để xử lý đơn. */
export function OrdersList() {
  const router = useRouter();
  const { data: all = [], isLoading, isError, refetch } = useOrders();
  const [q, setQ] = useState("");
  const [st, setSt] = useState<OrderStatus | "all">("all");
  const toast = useToast();
  const key = q.trim().toLowerCase();
  const rows = all.filter((o) => (!key || `${o.code} ${o.customer} ${o.phone}`.toLowerCase().includes(key)) && (st === "all" || o.status === st));
  const count = (s: OrderStatus) => all.filter((o) => o.status === s).length;
  return (
    <Access perm={PERMS.ORDERS_LIST}>
      <AdminList
        eyebrow="Cửa hàng · Đơn hàng"
        title="Đơn hàng"
        subtitle="Đơn mua hàng của khách. Tiền chỉ được ghi nhận khi cổng SePay báo về; BTC duyệt, giao, hủy và xác nhận hoàn tiền ở trang chi tiết đơn."
        search={{ value: q, onChange: setQ, label: "Tìm đơn hàng", placeholder: "Mã đơn, khách hàng, số điện thoại" }}
        filtered={!!key || st !== "all"}
        onReset={() => {
          setQ("");
          setSt("all");
        }}
        resetKey={`${key}|${st}`}
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        actions={
          <Button
            variant="ghost"
            icon="download"
            disabled={!rows.length}
            onClick={() => {
              downloadCsv(`don-hang-${st === "all" ? "tat-ca" : st.toLowerCase()}`, [
                ["Mã đơn", "Khách hàng", "Điện thoại", "Địa chỉ", "Sản phẩm", "Tiền hàng", "Ship", "Tổng", "Trạng thái", "Tạo lúc", "Thanh toán lúc", "Mã vận đơn", "Lý do hủy", "Ghi chú hoàn tiền"],
                ...rows.map((o) => [
                  o.code,
                  o.customer,
                  o.phone,
                  o.address,
                  o.items.map((i) => `${i.name} x${i.qty}`).join("; "),
                  o.total - o.ship,
                  o.ship,
                  o.total,
                  orderStatus(o.status).label,
                  formatDateTime(o.created),
                  o.paidAt ? formatDateTime(o.paidAt) : "",
                  o.shippingNote,
                  o.reason,
                  o.refundNote,
                ]),
              ]);
              toast(`Đã xuất ${rows.length} đơn hàng ra file CSV.`);
            }}
          >
            Xuất CSV
          </Button>
        }
        tabs={
          <Tabs<OrderStatus | "all">
            value={st}
            onChange={setSt}
            items={[
              { value: "all", label: "Tất cả", count: all.length },
              ...(Object.keys(ORDER_STATUS) as OrderStatus[]).filter((s) => count(s) > 0 || s === "PENDING_PAYMENT" || s === "PAID").map((s) => ({ value: s, label: ORDER_STATUS[s].label, count: count(s) })),
            ]}
          />
        }
        bandKind="money"
        stats={[
          ["Đơn hàng", all.length, "ink"],
          ["Doanh thu đã thanh toán", money(all.filter((o) => REVENUE_STATUSES.includes(o.status)).reduce((n, o) => n + o.total, 0)), "green"],
          ["Cần duyệt", count("PAID"), "amber"],
          ["Chờ hoàn tiền", count("REFUND_PENDING"), "red"],
        ]}
        cols={["Mã đơn", "Khách hàng", "Sản phẩm", { label: "Tổng tiền", r: true }, "Thanh toán", "Trạng thái", { label: "Tạo lúc", r: true }]}
        minWidth={980}
        rows={rows.map((o) => ({
          key: o.code,
          cells: [
            { t: o.code, mono: true },
            { t: o.customer, s: o.phone },
            { t: `${o.items[0]?.name ?? "—"}${o.items[0] ? ` ×${o.items[0].qty}` : ""}`, s: o.items.slice(1).map((i) => `${i.name} ×${i.qty}`) },
            { t: money(o.total), s: `Ship ${money(o.ship)}` },
            { t: o.paidAt ? "SePay" : "—", s: o.paidAt ? formatDateTime(o.paidAt) : o.status === "PENDING_PAYMENT" ? `Hạn ${formatDateTime(o.expiresAt)}` : undefined },
            { badge: orderStatus(o.status), s: o.cancelledBy ? CANCELLED_BY_LABEL[o.cancelledBy] : undefined },
            formatDateTime(o.created),
          ],
          onClick: () => router.push(`/admin/cmsOrders/${o.code}`),
        }))}
        emptyTitle="Chưa có đơn hàng"
        emptyHint="Đơn mới sẽ hiện ở đây khi khách đặt hàng trên app."
      />
    </Access>
  );
}
