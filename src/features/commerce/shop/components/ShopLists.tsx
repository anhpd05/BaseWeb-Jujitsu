"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Tabs } from "@/components/ui";
import { useToast } from "@/store/toast";
import { downloadCsv } from "@/lib/csv";
import { AdminList } from "@/components/patterns";
import { formatDate, formatDateTime } from "@/lib/format";
import { useOrders, useProducts } from "../hooks";
import { gatewayName, money, ORDER_STATUS, orderStatus, PRODUCT_TAG, productTag } from "../model";

/** Cửa hàng · Sản phẩm */
export function ProductsList() {
  const router = useRouter();
  const { data: all = [], isLoading, isError, refetch } = useProducts();
  const [q, setQ] = useState("");
  const [act, setAct] = useState("all");
  const [tag, setTag] = useState("all");
  const key = q.trim().toLowerCase();
  const rows = all.filter((p) => (!key || p.name.toLowerCase().includes(key)) && (act === "all" || String(p.active) === act) && (tag === "all" || p.tag === tag));
  const filtered = !!key || act !== "all" || tag !== "all";
  return (
    <AdminList
      eyebrow="Cửa hàng · Sản phẩm"
      title="Sản phẩm"
      subtitle="Danh mục sản phẩm của cửa hàng: giá, tồn kho và trạng thái bán. Bấm vào dòng để xem biến thể và chỉnh sửa."
      addLabel="Tạo sản phẩm"
      onAdd={() => router.push("/admin/cmsProductNew")}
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
      cols={["Sản phẩm", { label: "Giá", r: true }, { label: "Đánh giá", r: true }, { label: "Đã bán", r: true }, { label: "Lượt xem", r: true }, { label: "Tồn kho", r: true }, "Trạng thái", { label: "Cập nhật", r: true }]}
      minWidth={1020}
      rows={rows.map((p) => {
        const stock = p.variants.reduce((n, v) => n + v.qty, 0);
        const out = p.variants.filter((v) => v.qty === 0).length;
        const label = productTag(p.tag);
        return {
          key: p.id,
          cells: [
            { t: p.name, s: `${p.variants.length} biến thể` },
            { t: money(p.price), s: `Hiển thị ${money(p.display)}` },
            p.rating.toLocaleString("vi-VN", { minimumFractionDigits: 1 }),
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
  );
}

/** Cửa hàng · Đơn hàng */
export function OrdersList() {
  const router = useRouter();
  const { data: all = [], isLoading, isError, refetch } = useOrders();
  const [q, setQ] = useState("");
  const [st, setSt] = useState("all");
  const toast = useToast();
  const key = q.trim().toLowerCase();
  const rows = all.filter((o) => (!key || `${o.code} ${o.customer}`.toLowerCase().includes(key)) && (st === "all" || o.status === st));
  const count = (s: string) => all.filter((o) => o.status === s).length;
  return (
    <AdminList
      eyebrow="Cửa hàng · Đơn hàng"
      title="Đơn hàng"
      subtitle="Đơn mua hàng của khách. Trạng thái thanh toán do cổng SePay cập nhật nên trang này chỉ để xem."
      search={{ value: q, onChange: setQ, label: "Tìm đơn hàng", placeholder: "Mã đơn, khách hàng" }}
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
              ["Mã đơn", "Khách hàng", "Điện thoại", "Địa chỉ", "Sản phẩm", "Tiền hàng", "Ship", "Tổng", "Cổng thanh toán", "Mã giao dịch", "Trạng thái", "Tạo lúc", "Ghi chú"],
              ...rows.map((o) => [o.code, o.customer, o.phone, o.address, o.items.map((i) => `${i.name} x${i.qty}`).join("; "), o.total - o.ship, o.ship, o.total, gatewayName(o.payment), o.txnRef, orderStatus(o.status).label, formatDateTime(o.created), o.reason]),
            ]);
            toast(`Đã xuất ${rows.length} đơn hàng ra file CSV.`);
          }}
        >
          Xuất CSV
        </Button>
      }
      tabs={
        <Tabs
          value={st}
          onChange={setSt}
          items={[{ value: "all", label: "Tất cả", count: all.length }, ...Object.entries(ORDER_STATUS).map(([s, v]) => ({ value: s, label: v.label, count: count(s) }))]}
        />
      }
      bandKind="money"
      stats={[
        ["Đơn hàng", all.length, "ink"],
        ["Doanh thu đã thanh toán", money(all.filter((o) => o.status === "PAID").reduce((n, o) => n + o.total, 0)), "green"],
        ["Chờ thanh toán", count("PENDING_PAYMENT"), "amber"],
        ["Đã hủy", count("CANCELLED"), "red"],
      ]}
      cols={["Mã đơn", "Khách hàng", "Sản phẩm", { label: "Tổng tiền", r: true }, "Thanh toán", "Trạng thái", { label: "Tạo lúc", r: true }]}
      minWidth={980}
      rows={rows.map((o) => ({
        key: o.code,
        cells: [
          { t: o.code, mono: true },
          { t: o.customer, s: o.address },
          { t: `${o.items[0]?.name ?? "—"}${o.items[0] ? ` ×${o.items[0].qty}` : ""}`, s: o.items.slice(1).map((i) => `${i.name} ×${i.qty}`) },
          { t: money(o.total), s: `Ship ${money(o.ship)}` },
          { t: gatewayName(o.payment), s: o.txnRef || undefined },
          { badge: orderStatus(o.status) },
          formatDateTime(o.created),
        ],
        onClick: () => router.push(`/admin/cmsOrders/${o.code}`),
      }))}
      emptyTitle="Chưa có đơn hàng"
      emptyHint="Đơn mới sẽ hiện ở đây khi khách đặt hàng."
    />
  );
}
