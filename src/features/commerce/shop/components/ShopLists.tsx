"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Badge, Button, Icon, PersonCell, Tabs } from "@/components/ui";
import { useCan } from "@/context/AuthContext";
import { useToast } from "@/store/toast";
import { downloadCsv } from "@/lib/csv";
import { AdminList } from "@/components/patterns";
import { formatDate, formatDateTime } from "@/lib/format";
import { hasPermission, PERMS } from "@/lib/permissions";
import { useAuth } from "@/context/AuthContext";
import type { Order, OrderStatus, Product } from "@/api/commerce/shop";
import { useOrderAction, useOrders, useProducts } from "../hooks";
import { CANCELLED_BY_LABEL, LOW_STOCK, money, ORDER_STATUS, orderStatus, PRODUCT_TAG, productTag, REVENUE_STATUSES } from "../model";

/** Ảnh sản phẩm vuông (ảnh BTC dán, domain bất kỳ nên không dùng next/image); chưa có ảnh thì ô trống có icon. */
function ProductImg({ url, cls }: { url: string | null; cls: "sh-img" | "sh-pic" }) {
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <img src={url} alt="" className={cls} loading="lazy" /> : <span aria-hidden className={cls}><Icon name="image" /></span>;
}

/** Tồn kho + thanh: đỏ khi sắp hết (≤ LOW_STOCK), vàng khi có biến thể hết hàng; không nhận biến thể thì thanh rỗng. */
function StockMeter({ p }: { p: Product }) {
  const stock = p.variants.reduce((n, v) => n + v.qty, 0);
  const out = p.variants.filter((v) => v.qty === 0).length;
  const low = stock <= LOW_STOCK;
  return (
    <span className={`sh-stock${low ? " is-short" : out ? " is-warn" : ""}`}>
      <b>{stock.toLocaleString("vi-VN")}</b>
      <span className="sh-bar" aria-hidden>
        <i style={{ width: `${Math.min(100, (stock / 50) * 100)}%` }} />
      </span>
      {low ? <span className="sh-note">{stock === 0 ? "Hết hàng" : "Sắp hết hàng"}</span> : out > 0 && <span className="sh-note">{out} biến thể hết hàng</span>}
    </span>
  );
}

/** Điều kiện của chip lọc tồn kho: sắp hết = tổng tồn ≤ LOW_STOCK; có biến thể hết = ít nhất một biến thể về 0. */
const STOCK_TEST: Record<"all" | "low" | "out", (p: Product) => boolean> = {
  all: () => true,
  low: (p) => p.variants.reduce((n, v) => n + v.qty, 0) <= LOW_STOCK,
  out: (p) => p.variants.some((v) => v.qty === 0),
};

/** Biểu đồ cột doanh thu 7 ngày gần nhất (đơn đã nhận tiền, theo ngày thanh toán); cột cao nhất tô vàng. */
function RevenueSpark({ orders }: { orders: Order[] }) {
  const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });
  const sum = (d: Date) => orders.filter((o) => REVENUE_STATUSES.includes(o.status) && (o.paidAt ?? o.created).slice(0, 10) === day(d)).reduce((n, o) => n + o.total, 0);
  const vals = days.map(sum);
  const max = Math.max(...vals, 1);
  const short = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}tr` : n >= 1e3 ? `${Math.round(n / 1e3)}k` : String(n));
  return (
    <section className="sh-spark" aria-label="Doanh thu 7 ngày gần nhất">
      <header>
        <b>Doanh thu 7 ngày gần nhất</b>
        <span>{money(vals.reduce((a, b) => a + b, 0))}</span>
      </header>
      <ul>
        {days.map((d, i) => (
          <li key={i} className={vals[i] === max && vals[i] > 0 ? "is-top" : vals[i] === 0 ? "is-zero" : undefined}>
            {vals[i] > 0 && <span className="v">{short(vals[i])}</span>}
            <i style={{ height: vals[i] > 0 ? Math.max(6, Math.round((vals[i] / max) * 80)) : 2 }} />
            <span className="d">{`${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Nút "Duyệt đơn" ngay trên dòng cho đơn đã thanh toán; chỉ hiện khi tài khoản có quyền duyệt. */
function QuickApprove({ code }: { code: string }) {
  const run = useOrderAction();
  return (
    <span onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <Button size="sm" variant="primary" disabled={run.isPending} onClick={() => run.mutate({ code, action: "approve" })}>
        Duyệt đơn
      </Button>
    </span>
  );
}

/** Ảnh thư viện đầu tiên khác ảnh bìa, hiện đè lên thẻ khi rê chuột / focus; không có thì undefined. */
const alt = (p: Product) => p.images.find((u) => u !== p.imageUrl);

/** Màu số đếm trên tab đơn theo trạng thái. */
const TAB_TONE: Partial<Record<OrderStatus, string>> = { PENDING_PAYMENT: "amber", PAID: "ok", APPROVED: "blue", SHIPPING: "blue", DELIVERED: "blue", COMPLETED: "ok", CANCELLED: "grey", REFUND_PENDING: "amber", REFUNDED: "grey" };

/** Màu avatar chữ cái của khách, ổn định theo tên. */
const AVATARS = ["var(--brand-blue)", "var(--mat-3)", "var(--mat-4)", "var(--mat-5)", "var(--redSolid)", "var(--brand-navy-1)"];
const avatarColor = (name: string) => AVATARS[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATARS.length];
const initials = (name: string) => name.trim().split(/\s+/).slice(-2).map((w) => w[0]).join("").toUpperCase() || "?";

/** Cửa hàng · Sản phẩm: danh mục, giá, tồn kho, trạng thái bán; người có PRODUCTS_CREATE thấy nút tạo. */
export function ProductsList() {
  const router = useRouter();
  const canCreate = useCan("PRODUCTS_CREATE");
  const { data: all = [], isLoading, isError, refetch } = useProducts();
  const [q, setQ] = useState("");
  const [act, setAct] = useState("all");
  const [tag, setTag] = useState("all");
  const [view, setView] = useState<"grid" | "table">("grid");
  const [stock, setStock] = useState<"all" | "low" | "out">("all");
  const key = q.trim().toLowerCase();
  const rows = all.filter((p) => (!key || p.name.toLowerCase().includes(key)) && (act === "all" || String(p.active) === act) && (tag === "all" || p.tag === tag) && STOCK_TEST[stock](p));
  const filtered = !!key || act !== "all" || tag !== "all" || stock !== "all";
  return (
    <Access perm={PERMS.PRODUCTS_LIST}>
      <AdminList
        eyebrow="Cửa hàng · Sản phẩm"
        title="Sản phẩm"
        subtitle="Danh mục sản phẩm của cửa hàng: giá, tồn kho và trạng thái bán. Bấm vào dòng để xem biến thể và chỉnh sửa."
        actions={
          <div className="sh-views" role="group" aria-label="Kiểu xem">
            {(["grid", "table"] as const).map((v) => (
              <Button key={v} variant="ghost" aria-pressed={view === v} onClick={() => setView(v)}>
                {v === "grid" ? "Lưới thẻ" : "Bảng"}
              </Button>
            ))}
          </div>
        }
        tabs={
          <Tabs<"all" | "low" | "out">
            value={stock}
            onChange={setStock}
            items={[
              { value: "all", label: "Tất cả", count: all.length, tone: "grey" },
              { value: "low", label: "Sắp hết hàng", count: all.filter(STOCK_TEST.low).length, tone: "red" },
              { value: "out", label: "Có biến thể hết hàng", count: all.filter(STOCK_TEST.out).length, tone: "amber" },
            ]}
          />
        }
        grid={view === "grid"}
        tableClass="sh-tbl"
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
          setStock("all");
        }}
        resetKey={`${key}|${act}|${tag}|${stock}`}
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
          const label = productTag(p.tag);
          const tags = [p.active ? undefined : { label: "Ngừng bán", tone: "neutral" as const }, label].filter((t) => t != null);
          return {
            key: p.id,
            cells: [
              {
                t: (
                  <span className="sh-prod">
                    <ProductImg url={p.imageUrl} cls="sh-img" />
                    <span>
                      <span className="sh-name">{p.name}</span>
                      <span className="sh-sub">{p.variants.length} biến thể</span>
                    </span>
                  </span>
                ),
              },
              { t: <span className="sh-price">{money(p.price)}</span>, s: p.display > p.price ? <span className="sh-was">{money(p.display)}</span> : undefined },
              { t: String(p.sold), num: true },
              { t: p.views.toLocaleString("vi-VN"), num: true },
              { t: <StockMeter p={p} /> },
              { badge: [p.active ? { label: "Đang bán", tone: "ok" as const } : { label: "Ngừng bán", tone: "neutral" as const }, ...(label ? [label] : [])] },
              formatDate(p.updated),
            ],
            card: (
              <>
                <span className="sh-frame">
                  <ProductImg url={p.imageUrl} cls="sh-pic" />
                  {alt(p) && (
                    // eslint-disable-next-line @next/next/no-img-element -- ảnh thứ hai hiện khi rê chuột
                    <img src={alt(p)} alt="" className="sh-alt" loading="lazy" />
                  )}
                </span>
                <span className="sh-badges">
                  {tags.map((t) => (
                    <Badge key={t.label} tone={t.tone}>
                      {t.label}
                    </Badge>
                  ))}
                </span>
                <span className={`sh-body${p.active ? "" : " is-off"}`}>
                  <span className="sh-name">{p.name}</span>
                  <span className="sh-price-row">
                    <span className="sh-price">{money(p.price)}</span>
                    {p.display > p.price && <span className="sh-was">{money(p.display)}</span>}
                  </span>
                  <StockMeter p={p} />
                  <span className="sh-meta">
                    <span>{p.sold} đã bán</span>
                    <span>{p.views.toLocaleString("vi-VN")} lượt xem</span>
                    <span>{p.variants.length} biến thể</span>
                  </span>
                </span>
              </>
            ),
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
  const { user } = useAuth();
  const canApprove = hasPermission(user, "ORDERS_APPROVE");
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
              { value: "all", label: "Tất cả", count: all.length, tone: "grey" },
              ...(Object.keys(ORDER_STATUS) as OrderStatus[]).filter((s) => count(s) > 0 || s === "PENDING_PAYMENT" || s === "PAID").map((s) => ({ value: s, label: ORDER_STATUS[s].label, count: count(s), tone: TAB_TONE[s] })),
            ]}
          />
        }
        bandKind="money"
        tableClass="sh-tbl"
        extra={<RevenueSpark orders={all} />}
        stats={[
          ["Đơn hàng", all.length, "ink"],
          ["Doanh thu đã thanh toán", money(all.filter((o) => REVENUE_STATUSES.includes(o.status)).reduce((n, o) => n + o.total, 0)), "green"],
          ["Cần duyệt", count("PAID"), "amber"],
          ["Chờ hoàn tiền", count("REFUND_PENDING"), "red"],
        ]}
        cols={["Mã đơn", "Khách hàng", "Sản phẩm", { label: "Tổng tiền", r: true }, "Thanh toán", "Trạng thái", { label: "Tạo lúc", r: true }, ...(canApprove ? ["Thao tác"] : [])]}
        minWidth={1080}
        rows={rows.map((o) => {
          return {
            key: o.code,
            className: o.status === "PAID" ? "is-attn" : o.status === "REFUND_PENDING" ? "is-refund" : undefined,
            cells: [
              { t: <span className="sh-code">{o.code}</span> },
              { t: <PersonCell initials={initials(o.customer)} color={avatarColor(o.customer)} name={o.customer} meta={o.phone} /> },
              { t: `${o.items[0]?.name ?? "—"}${o.items[0] ? ` ×${o.items[0].qty}` : ""}`, s: o.items.slice(1).map((i) => `${i.name} ×${i.qty}`) },
              { t: <span className={`sh-total${o.status === "CANCELLED" ? " is-void" : ""}`}>{money(o.total)}</span>, s: `Ship ${money(o.ship)}` },
              { t: o.paidAt ? "SePay" : "—", s: o.paidAt ? formatDateTime(o.paidAt) : o.status === "PENDING_PAYMENT" ? `Hạn ${formatDateTime(o.expiresAt)}` : undefined },
              { t: <span className="sh-st"><Badge tone={orderStatus(o.status).tone}>{orderStatus(o.status).label}</Badge>{o.cancelledBy && <small>{CANCELLED_BY_LABEL[o.cancelledBy]}</small>}</span> },
              formatDateTime(o.created),
              ...(canApprove ? [{ t: o.status === "PAID" ? <QuickApprove code={o.code} /> : undefined }] : []),
            ],
            onClick: () => router.push(`/admin/cmsOrders/${o.code}`),
          };
        })}
        emptyTitle="Chưa có đơn hàng"
        emptyHint="Đơn mới sẽ hiện ở đây khi khách đặt hàng trên app."
      />
    </Access>
  );
}
