"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Tabs } from "@/components/ui";
import { useToast } from "@/store/toast";
import { downloadCsv } from "@/lib/csv";
import { AdminList, ConfirmActionDialog, filterSelect as sel, type ConfirmAction as Confirm } from "@/components/patterns";
import { formatDate, formatDateTime } from "@/lib/format";
import { useOrders, useProducts } from "../hooks";
import { money, ORDER_STATUS, orderStatus, PAYMENT_NOTE, paymentStatus } from "../model";

/** Thương mại · Sản phẩm */
export function ProductsList() {
  const router = useRouter();
  const { data: all = [] } = useProducts();
  const [q, setQ] = useState("");
  const [act, setAct] = useState("all");
  const [tag, setTag] = useState("all");
  const rows = all.filter((p) => (!q || p.name.toLowerCase().includes(q.toLowerCase())) && (act === "all" || String(p.active) === act) && (tag === "all" || p.tag === tag));
  const revenue = all.reduce((n, p) => n + p.sold * p.price, 0);
  return (
    <AdminList
      kanji="SẢN PHẨM"
      eyebrow="Thương mại · Sản phẩm"
      title="Sản phẩm"
      subtitle="Thống kê tính trên dữ liệu đang nạp — không phải báo cáo doanh thu toàn hệ thống, không phải lệ phí giải."
      addLabel="Tạo sản phẩm"
      onAdd={() => router.push("/admin/cmsProductNew")}
      search={{ value: q, onChange: setQ, placeholder: "Tìm tên sản phẩm" }}
      filters={[
        sel(act, setAct, [
          ["all", "Mọi trạng thái"],
          ["true", "Đang bán"],
          ["false", "Ngừng bán"],
        ]),
        sel(tag, setTag, [
          ["all", "Mọi nhãn"],
          ["hot", "Hot"],
          ["popular", "Popular"],
          ["new", "New"],
        ]),
      ]}
      kpis={[
        { label: "Sản phẩm", value: all.length },
        { label: "Đã bán", value: all.reduce((n, p) => n + p.sold, 0) },
        {
          label: "Lượt xem",
          value: all.reduce((n, p) => n + p.views, 0).toLocaleString("vi-VN"),
        },
        { label: "Doanh thu (dữ liệu đã nạp)", value: money(revenue) },
      ]}
      cols={["Sản phẩm", "Giá / giá hiển thị", "Rating", "Đã bán", "Lượt xem", "Trạng thái", "Cập nhật"]}
      rows={rows.map((p) => ({
        key: p.id,
        cells: [
          {
            t: p.name,
            s: `${p.variants.length} biến thể${p.tag ? ` · ${p.tag.toUpperCase()}` : ""}`,
            img: true,
          },
          { t: money(p.price), s: `Hiển thị ${money(p.display)}` },
          `★ ${p.rating}`,
          { t: String(p.sold), num: true },
          { t: p.views.toLocaleString("vi-VN"), num: true },
          {
            badge: p.active ? { label: "Đang bán", tone: "ok" } : { label: "Ngừng", tone: "neutral" },
          },
          formatDate(p.updated),
        ],
        onClick: () => router.push(`/admin/cmsProducts/${p.id}`),
        expand: p.variants.map((v) => `${v.name}: ${v.qty} tồn · ${v.sold} đã bán`).join(" · "),
      }))}
      empty={!rows.length}
      note="ProductTable còn TODO form sửa nhanh — sửa qua trang chi tiết."
    />
  );
}

/** Thương mại · Đơn hàng */
export function OrdersList() {
  const router = useRouter();
  const { data: all = [] } = useOrders();
  const [q, setQ] = useState("");
  const [st, setSt] = useState("all");
  const toast = useToast();
  const key = q.trim().toLowerCase();
  const rows = all.filter((o) => (!key || `${o.code} ${o.customer}`.toLowerCase().includes(key)) && (st === "all" || o.status === st));
  return (
    <AdminList
      kanji="ĐƠN HÀNG"
      eyebrow="Thương mại · Đơn hàng"
      title="Đơn hàng"
      subtitle="Thanh toán qua SePay — commerce chuyển trạng thái đơn (IPN thành công → đã thanh toán; IPN lỗi hoặc hết hạn giữ hàng → hủy). CMS chỉ xem."
      search={{ value: q, onChange: setQ, placeholder: "Tìm mã đơn, khách hàng" }}
      actions={
        <Button
          variant="ghost"
          icon="download"
          disabled={!rows.length}
          onClick={() => {
            downloadCsv(`don-hang-${st === "all" ? "tat-ca" : st.toLowerCase()}`, [
              ["Mã đơn", "Khách hàng", "Điện thoại", "Địa chỉ", "Sản phẩm", "Tiền hàng", "Ship", "Tổng", "Cổng thanh toán", "Mã giao dịch", "Trạng thái", "Tạo lúc", "Ghi chú"],
              ...rows.map((o) => [o.code, o.customer, o.phone, o.address, o.items.map((i) => `${i.name} x${i.qty}`).join("; "), o.total - o.ship, o.ship, o.total, o.payment, o.txnRef, orderStatus(o.status).label, formatDateTime(o.created), o.reason]),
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
          items={[
            { value: "all", label: "Tất cả", count: all.length },
            ...Object.entries(ORDER_STATUS).map(([s, v]) => ({
              value: s,
              label: v.label,
              count: all.filter((o) => o.status === s).length,
            })),
          ]}
        />
      }
      kpis={[
        { label: "Đơn đã tải", value: all.length },
        {
          label: "Tổng giá trị",
          value: money(all.reduce((n, o) => n + o.total, 0)),
        },
        {
          label: "Chờ thanh toán",
          value: all.filter((o) => o.status === "PENDING_PAYMENT").length,
        },
        {
          label: "Đã hủy",
          value: all.filter((o) => o.status === "CANCELLED").length,
        },
      ]}
      cols={["Mã đơn", "Khách hàng", "Sản phẩm", "Tổng / ship", "Thanh toán", "Trạng thái", "Tạo lúc"]}
      rows={rows.map((o) => ({
        key: o.code,
        cells: [
          { t: o.code, mono: true },
          { t: o.customer, s: o.address },
          o.items.map((i) => `${i.name} ×${i.qty}`).join(", "),
          { t: money(o.total), s: `Ship ${money(o.ship)}` },
          { t: o.payment, s: paymentStatus(o.status) },
          { badge: orderStatus(o.status) },
          formatDateTime(o.created),
        ],
        onClick: () => router.push(`/admin/cmsOrders/${o.code}`),
      }))}
      empty={!rows.length}
      note={PAYMENT_NOTE}
    />
  );
}
