"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog, Select, Tabs } from "@/components/ui";
import { useAthletes } from "@/features/athletes";
import { useEvents } from "@/features/events";
import { formatDate, formatDateTime } from "@/lib/format";
import { useAdmins, useDeleteVideo, useOrders, useProducts, useVideos, useRoles } from "../hooks";
import { money, ORDER_STATUS, orderStatus, PAYMENT_NOTE, paymentStatus } from "../model";
import { AssignRoleModal } from "./AssignRoleModal";
import { CmsList } from "./CmsPage";
import { VideoFormModal } from "./VideoFormModal";

const sel = (value: string, set: (v: string) => void, options: [string, string][]) => <Select value={value} onChange={(e) => set(e.target.value)} options={options.map(([v, l]) => ({ value: v, label: l }))} />;

type Confirm = { title: string; eyebrow: string; body: string; ok: string; run: () => void };

function Confirmer({ c, onClose }: { c: Confirm | null; onClose: () => void }) {
  if (!c) return null;
  return (
    <ConfirmDialog
      title={c.title}
      eyebrow={c.eyebrow}
      danger
      confirmLabel={c.ok}
      body={[c.body]}
      onClose={onClose}
      onConfirm={() => {
        c.run();
        onClose();
      }}
    />
  );
}

/** CMS · Video */
export function VideosList() {
  const { data: all = [] } = useVideos();
  const { data: events = [] } = useEvents();
  const { data: athletes = [] } = useAthletes();
  const del = useDeleteVideo();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [st, setSt] = useState("all");
  const [ft, setFt] = useState("all");
  const [dialog, setDialog] = useState<{ id: number | null } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const rows = all.filter((v) => (!q || v.title.toLowerCase().includes(q.toLowerCase())) && (cat === "all" || v.cat === cat) && (st === "all" || String(v.active) === st) && (ft === "all" || String(v.featured) === ft));
  return (
    <>
      <CmsList
        kanji="VIDEO"
        eyebrow="CMS · Video"
        title="Video"
        subtitle="Nội dung của giải (module nội dung thuộc competition): video có thể gắn với giải, VĐV, trận dùng chung."
        addLabel="Thêm video"
        onAdd={() => setDialog({ id: null })}
        search={{ value: q, onChange: setQ, placeholder: "Tìm tiêu đề" }}
        filters={[
          sel(cat, setCat, [["all", "Mọi danh mục"], ...["Full fight", "Highlight", "Hướng dẫn", "Phỏng vấn", "Faceoff"].map((c) => [c, c] as [string, string])]),
          sel(st, setSt, [["all", "Mọi trạng thái"], ["true", "Đang hiện"], ["false", "Đang ẩn"]]),
          sel(ft, setFt, [["all", "Nổi bật: tất cả"], ["true", "Nổi bật"]]),
        ]}
        cols={["Video", "Danh mục", "Gắn với", "Trạng thái", "Nổi bật", "Xuất bản / tạo", "Lượt xem"]}
        rows={rows.map((v) => ({
          key: v.id,
          cells: [
            { t: v.title, s: v.url, img: true },
            v.cat,
            v.eventId
              ? {
                  t: events.find((e) => e.id === v.eventId)?.name ?? v.eventId,
                  s: [v.matchLabel && `Trận ${v.matchLabel}`, v.athleteId && athletes.find((a) => a.id === v.athleteId)?.fullName].filter(Boolean).join(" · "),
                }
              : "—",
            { badge: v.active ? { label: "Đang hiện", tone: "ok" } : { label: "Đang ẩn", tone: "neutral" } },
            v.featured ? { badge: { label: "Nổi bật", tone: "ink" } } : "—",
            { t: formatDate(v.publish), s: `Tạo ${formatDate(v.created)}` },
            { t: v.views.toLocaleString("vi-VN"), num: true },
          ],
          onClick: () => setDialog({ id: v.id }),
          onDelete: () => setConfirm({ title: "Xóa video", eyebrow: v.title, body: "Xóa video khỏi thư viện CMS.", ok: "Xóa", run: () => del.mutate(v.id) }),
        }))}
        empty={!rows.length}
      />
      {dialog && <VideoFormModal video={all.find((v) => v.id === dialog.id) ?? null} count={all.length} onClose={() => setDialog(null)} />}
      <Confirmer c={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}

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
    <CmsList
      kanji="SẢN PHẨM"
      eyebrow="Thương mại · Sản phẩm"
      title="Sản phẩm"
      subtitle="Thống kê tính trên dữ liệu đang nạp — không phải báo cáo doanh thu toàn hệ thống, không phải lệ phí giải."
      addLabel="Tạo sản phẩm"
      onAdd={() => router.push("/admin/cmsProductNew")}
      search={{ value: q, onChange: setQ, placeholder: "Tìm tên sản phẩm" }}
      filters={[sel(act, setAct, [["all", "Mọi trạng thái"], ["true", "Đang bán"], ["false", "Ngừng bán"]]), sel(tag, setTag, [["all", "Mọi nhãn"], ["hot", "Hot"], ["popular", "Popular"], ["new", "New"]])]}
      kpis={[
        { label: "Sản phẩm", value: all.length },
        { label: "Đã bán", value: all.reduce((n, p) => n + p.sold, 0) },
        { label: "Lượt xem", value: all.reduce((n, p) => n + p.views, 0).toLocaleString("vi-VN") },
        { label: "Doanh thu (dữ liệu đã nạp)", value: money(revenue) },
      ]}
      cols={["Sản phẩm", "Giá / giá hiển thị", "Rating", "Đã bán", "Lượt xem", "Trạng thái", "Cập nhật"]}
      rows={rows.map((p) => ({
        key: p.id,
        cells: [
          { t: p.name, s: `${p.variants.length} biến thể${p.tag ? ` · ${p.tag.toUpperCase()}` : ""}`, img: true },
          { t: money(p.price), s: `Hiển thị ${money(p.display)}` },
          `★ ${p.rating}`,
          { t: String(p.sold), num: true },
          { t: p.views.toLocaleString("vi-VN"), num: true },
          { badge: p.active ? { label: "Đang bán", tone: "ok" } : { label: "Ngừng", tone: "neutral" } },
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
  const rows = all.filter((o) => (!q || o.code.toLowerCase().includes(q.toLowerCase())) && (st === "all" || o.status === st));
  return (
    <CmsList
      kanji="ĐƠN HÀNG"
      eyebrow="Thương mại · Đơn hàng"
      title="Đơn hàng"
      subtitle="Thanh toán qua VNPAY — commerce chuyển trạng thái đơn (IPN thành công → đã thanh toán; IPN lỗi hoặc hết hạn giữ hàng → hủy). CMS chỉ xem."
      search={{ value: q, onChange: setQ, placeholder: "Tìm mã đơn" }}
      tabs={<Tabs value={st} onChange={setSt} items={[{ value: "all", label: "Tất cả", count: all.length }, ...Object.entries(ORDER_STATUS).map(([s, v]) => ({ value: s, label: v.label, count: all.filter((o) => o.status === s).length }))]} />}
      kpis={[
        { label: "Đơn đã tải", value: all.length },
        { label: "Tổng giá trị", value: money(all.reduce((n, o) => n + o.total, 0)) },
        { label: "Chờ thanh toán", value: all.filter((o) => o.status === "PENDING_PAYMENT").length },
        { label: "Đã hủy", value: all.filter((o) => o.status === "CANCELLED").length },
      ]}
      cols={["Mã đơn", "Khách hàng", "Sản phẩm", "Tổng / ship", "Thanh toán", "Trạng thái", "Tạo lúc"]}
      rows={rows.map((o) => ({
        key: o.code,
        cells: [{ t: o.code, mono: true }, { t: o.customer, s: o.address }, o.items.map((i) => `${i.name} ×${i.qty}`).join(", "), { t: money(o.total), s: `Ship ${money(o.ship)}` }, { t: o.payment, s: paymentStatus(o.status) }, { badge: orderStatus(o.status) }, formatDateTime(o.created)],
        onClick: () => router.push(`/admin/cmsOrders/${o.code}`),
      }))}
      empty={!rows.length}
      note={PAYMENT_NOTE}
    />
  );
}

/** Hệ thống · Tài khoản admin */
export function AdminsList() {
  const { data: all = [] } = useAdmins();
  const { data: roles = [] } = useRoles();
  const [q, setQ] = useState("");
  const [assign, setAssign] = useState<string | null>(null);
  const rows = all.filter((a) => !q || a.username.toLowerCase().includes(q.toLowerCase()));
  const target = all.find((a) => a.username === assign);
  return (
    <>
      <CmsList
        kanji="TÀI KHOẢN"
        eyebrow="Hệ thống · Tài khoản nội bộ"
        title="Tài khoản nội bộ"
        subtitle="Tài khoản nội bộ (identity): BTC, nhân viên, trọng tài chính. Màn này chỉ gán vai trò — chưa có form tạo tài khoản/mật khẩu."
        search={{ value: q, onChange: setQ, placeholder: "Tìm username" }}
        cols={["Username", "Họ tên", "Vai trò", "Trạng thái", "Tạo ngày"]}
        rows={rows.map((a) => ({
          key: a.username,
          cells: [{ t: a.username, mono: true }, a.full_name, { t: a.role, s: a.desc }, { badge: a.active ? { label: "Active", tone: "ok" } : { label: "Inactive", tone: "neutral" } }, formatDate(a.created)],
          onClick: () => setAssign(a.username),
          action: "Gán vai",
        }))}
        empty={false}
      />
      {target && <AssignRoleModal admin={target} roles={roles.map((r) => r.name)} onClose={() => setAssign(null)} />}
    </>
  );
}
