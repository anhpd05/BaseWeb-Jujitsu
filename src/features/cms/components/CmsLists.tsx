"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog, Select, Tabs, usePagination, useToast } from "@/components/ui";
import { formatDate, formatDateTime, initials } from "@/lib/format";
import { useAdmins, useCatalogReferees, useDeleteLeague, useDeleteProAthlete, useDeleteVideo, useLeagues, useOrders, useProAthletes, useProducts, useProEvents, useSaveLeague, useSaveProAthlete, useVideos, useRoles } from "../hooks";
import { money, ORDER_STATUS, orderStatus, PRO_EVENT_STATUS } from "../model";
import { weightClasses } from "../api";
import { AssignRoleModal } from "./AssignRoleModal";
import { CmsFormModal, type CmsField } from "./CmsFormModal";
import { CmsList, type CmsRow } from "./CmsPage";
import { VideoFormModal } from "./VideoFormModal";

const sel = (value: string, set: (v: string) => void, options: [string, string][]) => <Select value={value} onChange={(e) => set(e.target.value)} options={options.map(([v, l]) => ({ value: v, label: l }))} />;
const num = (v: unknown) => (v === "" || v == null ? 0 : +(v as string));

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

/** CMS · VĐV PRO */
export function ProAthletesList() {
  const router = useRouter();
  const { data: all = [] } = useProAthletes();
  const save = useSaveProAthlete();
  const del = useDeleteProAthlete();
  const [q, setQ] = useState("");
  const [wc, setWc] = useState("all");
  const [club, setClub] = useState("all");
  const [nat, setNat] = useState("all");
  const [g, setG] = useState("all");
  const [form, setForm] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const query = q.toLowerCase();
  const rows = all.filter((a) => (!query || `${a.full_name} ${a.nickname}`.toLowerCase().includes(query)) && (wc === "all" || a.weight_class === wc) && (club === "all" || a.club === club) && (nat === "all" || a.nationality === nat) && (g === "all" || a.gender === g));
  const page = usePagination(rows, 8, `${query}|${wc}|${club}|${nat}|${g}`);
  const WC = weightClasses();
  const fields: CmsField[] = [
    { key: "full_name", label: "Họ tên", required: true },
    { key: "nickname", label: "Nickname" },
    { key: "birth_year", label: "Năm sinh", type: "number", required: true },
    { key: "gender", label: "Giới tính", type: "select", options: ["Nam", "Nữ"], required: true },
    { key: "weight_class", label: "Hạng cân", type: "select", options: WC, required: true },
    { key: "club", label: "CLB" },
    { key: "nationality", label: "Quốc tịch" },
    { key: "height_cm", label: "Chiều cao (cm)", type: "number" },
    { key: "weight_kg", label: "Cân nặng (kg)", type: "number" },
    { key: "reach_cm", label: "Sải tay (cm)", type: "number" },
    { key: "avatar", label: "Ảnh đại diện", type: "upload" },
  ];
  const cmsRows: CmsRow[] = page.rows.map((a) => ({
    key: a.id,
    cells: [
      { t: a.full_name, s: `"${a.nickname}" · ${a.gender}`, av: initials(`${a.full_name} X`) },
      { t: a.weight_class, s: `Rank #${a.rank}` },
      { t: String(a.birth_year), s: `${2026 - a.birth_year} tuổi` },
      { t: a.nationality, s: a.club },
      { t: `${a.height_cm} cm · ${a.weight_kg} kg`, s: `Sải tay ${a.reach_cm} cm` },
      { t: `${a.w}-${a.l}-${a.d}`, num: true },
      formatDate(a.updated),
    ],
    onClick: () => router.push(`/admin/cmsAthletes/${a.id}`),
    onDelete: () => setConfirm({ title: "Xóa VĐV PRO", eyebrow: a.full_name, body: "Xóa hồ sơ PRO và ẩn khỏi xếp hạng.", ok: "Xóa", run: () => del.mutate(a.id) }),
  }));
  return (
    <>
      <CmsList
        kanji="VĐV"
        eyebrow="CMS · VĐV PRO"
        title="Vận động viên PRO"
        subtitle="Hồ sơ IAthlete (PRO) — khác hồ sơ VĐV TTTC có ngày sinh/CCCD."
        addLabel="Thêm VĐV PRO"
        onAdd={() => setForm(true)}
        search={{ value: q, onChange: setQ, placeholder: "Tìm tên hoặc nickname" }}
        filters={[
          sel(wc, setWc, [["all", "Mọi hạng cân"], ...WC.map((w) => [w, w] as [string, string])]),
          sel(club, setClub, [["all", "Mọi CLB"], ...["CLB A", "CLB B", "CLB C", "CLB D"].map((w) => [w, w] as [string, string])]),
          sel(nat, setNat, [["all", "Mọi quốc tịch"], ["Việt Nam", "Việt Nam"], ["Thái Lan", "Thái Lan"]]),
          sel(g, setG, [["all", "Mọi giới"], ["Nam", "Nam"], ["Nữ", "Nữ"]]),
        ]}
        cols={["VĐV", "Hạng / rank", "Năm sinh", "Quốc tịch / CLB", "Thể chất", "W-L-D", "Cập nhật"]}
        rows={cmsRows}
        empty={!rows.length}
        pager={page}
        note="Legacy CMS/PRO — phạm vi kế thừa cho Jujitsu chưa chốt (file 08). Màn giữ để không mất inventory."
      />
      {form && (
        <CmsFormModal
          title="Thêm VĐV PRO"
          fields={fields}
          loading={save.isPending}
          onClose={() => setForm(false)}
          onSubmit={(v) =>
            save.mutate(
              { id: null, input: { full_name: v.full_name as string, nickname: v.nickname as string, birth_year: num(v.birth_year), gender: v.gender as "Nam" | "Nữ", weight_class: v.weight_class as string, club: v.club as string, nationality: v.nationality as string, height_cm: num(v.height_cm), weight_kg: num(v.weight_kg), reach_cm: num(v.reach_cm) } },
              { onSuccess: () => setForm(false) },
            )
          }
        />
      )}
      <Confirmer c={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}

/** CMS · Hệ thống giải */
export function LeaguesList() {
  const router = useRouter();
  const { data: all = [] } = useLeagues();
  const save = useSaveLeague();
  const del = useDeleteLeague();
  const [q, setQ] = useState("");
  const [form, setForm] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const rows = all.filter((l) => !q || l.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <CmsList
        kanji="GIẢI ĐẤU"
        eyebrow="CMS · Hệ thống giải"
        title="Hệ thống giải (League)"
        subtitle="Nhóm giải cấp hệ thống. Cổng BTC tạo giải TTTC tự gắn league — luồng này riêng."
        addLabel="Tạo league"
        onAdd={() => setForm(true)}
        search={{ value: q, onChange: setQ, placeholder: "Tìm league" }}
        cols={["League", "Số event", "Cập nhật"]}
        rows={rows.map((l) => ({
          key: l.id,
          cells: [{ t: l.name, av: "LG" }, { t: String(l.eventCount), num: true }, formatDate(l.updated)],
          onClick: () => router.push(`/admin/cmsLeagues/${l.id}`),
          onDelete: () => setConfirm({ title: "Xóa league", eyebrow: l.name, body: "Xóa league khỏi CMS.", ok: "Xóa", run: () => del.mutate(l.id) }),
        }))}
        empty={false}
        note="Legacy CMS/PRO — phạm vi kế thừa cho Jujitsu chưa chốt (file 08). Màn giữ để không mất inventory."
      />
      {form && (
        <CmsFormModal
          title="Tạo league"
          fields={[{ key: "name", label: "Tên", required: true }, { key: "logo", label: "Logo", type: "upload" }]}
          loading={save.isPending}
          onClose={() => setForm(false)}
          onSubmit={(v) => save.mutate({ id: null, name: v.name as string }, { onSuccess: () => setForm(false) })}
        />
      )}
      <Confirmer c={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}

/** CMS · Event PRO */
export function ProEventsList() {
  const router = useRouter();
  const toast = useToast();
  const { data: all = [] } = useProEvents();
  const { data: leagues = [] } = useLeagues();
  const [q, setQ] = useState("");
  const [lg, setLg] = useState("all");
  const [st, setSt] = useState("all");
  const [form, setForm] = useState(false);
  const rows = all.filter((e) => (!q || e.name.toLowerCase().includes(q.toLowerCase())) && (lg === "all" || String(e.league_id) === lg) && (st === "all" || e.status === st));
  return (
    <>
      <CmsList
        kanji="TRẬN ĐẤU"
        eyebrow="CMS · Event PRO"
        title="Event PRO"
        subtitle="Event đơn ngày, trận xếp thứ tự kéo-thả — không phải board nhiều ngày/sàn TTTC."
        addLabel="Tạo event"
        onAdd={() => setForm(true)}
        search={{ value: q, onChange: setQ, placeholder: "Tìm tên event" }}
        filters={[sel(lg, setLg, [["all", "Mọi league"], ...leagues.map((l) => [String(l.id), l.name] as [string, string])]), sel(st, setSt, [["all", "Mọi trạng thái"], ["UPCOMING", "Sắp tới"], ["ENDED", "Đã kết thúc"]])]}
        cols={["Event", "League", "Bắt đầu", "Địa điểm", "Trạng thái"]}
        rows={rows.map((e) => ({
          key: e.id,
          cells: [{ t: e.name, av: "EV" }, e.league, e.start, { t: e.location, s: e.address }, { badge: PRO_EVENT_STATUS[e.status] }],
          onClick: () => router.push(`/admin/cmsEvents/${e.id}`),
          onDelete: () => toast("Xóa event cần xác nhận quyền (permissionAccess)."),
        }))}
        empty={!rows.length}
        note="Legacy CMS/PRO — phạm vi kế thừa cho Jujitsu chưa chốt (file 08). Màn giữ để không mất inventory."
      />
      {form && (
        <CmsFormModal
          title="Tạo event PRO"
          fields={[
            { key: "name", label: "Tên event", required: true },
            { key: "league", label: "League", type: "select", options: leagues.map((l) => l.name), required: true },
            { key: "start", label: "Bắt đầu", type: "datetime-local", required: true },
            { key: "location", label: "Địa điểm" },
            { key: "address", label: "Địa chỉ" },
            { key: "poster", label: "Poster", type: "upload" },
            { key: "status", label: "Trạng thái", type: "select", options: ["UPCOMING", "LIVE", "ENDED"] },
          ]}
          onClose={() => setForm(false)}
          onSubmit={() => {
            setForm(false);
            toast("Đã tạo event (mô phỏng).");
          }}
        />
      )}
    </>
  );
}

/** CMS · Trọng tài (catalog) */
export function RefereeCatalogList() {
  const router = useRouter();
  const toast = useToast();
  const { data: all = [] } = useCatalogReferees();
  const [q, setQ] = useState("");
  const [lv, setLv] = useState("all");
  const [form, setForm] = useState(false);
  const rows = all.filter((r) => (!q || r.full_name.toLowerCase().includes(q.toLowerCase())) && (lv === "all" || r.level === lv));
  const page = usePagination(rows, 8, `${q}|${lv}`);
  return (
    <>
      <CmsList
        kanji="TRỌNG TÀI"
        eyebrow="CMS · Danh mục trọng tài"
        title="Trọng tài (catalog)"
        subtitle="Hồ sơ hệ thống — khác bản chụp trọng tài của từng giải (màn BTC › Trọng tài)."
        addLabel="Thêm trọng tài"
        onAdd={() => setForm(true)}
        search={{ value: q, onChange: setQ, placeholder: "Tìm tên" }}
        filters={[sel(lv, setLv, [["all", "Mọi cấp"], ["Quốc tế", "Quốc tế"], ["Quốc gia", "Quốc gia"], ["Cấp 1", "Cấp 1"], ["Cấp 2", "Cấp 2"]])]}
        cols={["Trọng tài", "Năm sinh", "Cấp", "Quốc tịch", "Đơn vị gốc"]}
        rows={page.rows.map((r) => ({
          key: r.id,
          cells: [
            { t: r.full_name, av: initials(r.full_name) },
            { t: String(r.birth_year), s: `${2026 - (r.birth_year ?? 0)} tuổi` },
            r.level,
            r.nationality,
            r.unitName ? r.unitName : { badge: { label: "Chưa có đơn vị", tone: "red" } },
          ],
          onClick: () => router.push(`/admin/cmsRefs/${r.id}`),
          onDelete: () => toast("Xóa trọng tài catalog cần quyền quản trị."),
        }))}
        empty={!rows.length}
        pager={page}
        note="Legacy CMS/PRO — phạm vi kế thừa cho Jujitsu chưa chốt (file 08). Màn giữ để không mất inventory."
      />
      {form && (
        <CmsFormModal
          title="Thêm trọng tài (catalog)"
          fields={[
            { key: "full_name", label: "Họ tên", required: true },
            { key: "birth_year", label: "Năm sinh", type: "number" },
            { key: "level", label: "Cấp", type: "select", options: ["Quốc tế", "Quốc gia", "Cấp 1", "Cấp 2"] },
            { key: "nationality", label: "Quốc tịch" },
            { key: "avatar", label: "Ảnh", type: "upload" },
          ]}
          onClose={() => setForm(false)}
          onSubmit={() => {
            setForm(false);
            toast("Đã thêm trọng tài vào catalog.");
          }}
        />
      )}
    </>
  );
}

/** CMS · Video */
export function VideosList() {
  const { data: all = [] } = useVideos();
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
        subtitle="Thư viện video CMS — không phải fullfight/highlight gắn với một trận."
        addLabel="Thêm video"
        onAdd={() => setDialog({ id: null })}
        search={{ value: q, onChange: setQ, placeholder: "Tìm tiêu đề" }}
        filters={[
          sel(cat, setCat, [["all", "Mọi danh mục"], ...["Full fight", "Highlight", "Hướng dẫn", "Phỏng vấn", "Faceoff"].map((c) => [c, c] as [string, string])]),
          sel(st, setSt, [["all", "Mọi trạng thái"], ["true", "Đang hiện"], ["false", "Đang ẩn"]]),
          sel(ft, setFt, [["all", "Nổi bật: tất cả"], ["true", "Nổi bật"]]),
        ]}
        cols={["Video", "Danh mục", "Trạng thái", "Nổi bật", "Xuất bản / tạo", "Lượt xem"]}
        rows={rows.map((v) => ({
          key: v.id,
          cells: [
            { t: v.title, s: v.url, img: true },
            v.cat,
            { badge: v.active ? { label: "Đang hiện", tone: "ok" } : { label: "Đang ẩn", tone: "neutral" } },
            v.featured ? { badge: { label: "Nổi bật", tone: "ink" } } : "—",
            { t: formatDate(v.publish), s: `Tạo ${formatDate(v.created)}` },
            { t: v.views.toLocaleString("vi-VN"), num: true },
          ],
          onClick: () => setDialog({ id: v.id }),
          onDelete: () => setConfirm({ title: "Xóa video", eyebrow: v.title, body: "Xóa video khỏi thư viện CMS.", ok: "Xóa", run: () => del.mutate(v.id) }),
        }))}
        empty={!rows.length}
        note="Legacy CMS/PRO — phạm vi kế thừa cho Jujitsu chưa chốt (file 08). Màn giữ để không mất inventory."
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
  const statuses = [...new Set(all.map((o) => o.status))];
  return (
    <CmsList
      kanji="ĐƠN HÀNG"
      eyebrow="Thương mại · Đơn hàng"
      title="Đơn hàng"
      subtitle="VNPAY và vận đơn thuộc commerce — không phải phí đăng ký giải."
      search={{ value: q, onChange: setQ, placeholder: "Tìm mã đơn" }}
      tabs={<Tabs value={st} onChange={setSt} items={[{ value: "all", label: "Tất cả", count: all.length }, ...statuses.map((s) => ({ value: s, label: ORDER_STATUS[s]?.label ?? s, count: all.filter((o) => o.status === s).length }))]} />}
      kpis={[
        { label: "Đơn đã tải", value: all.length },
        { label: "Tổng giá trị", value: money(all.reduce((n, o) => n + o.total, 0)) },
        { label: "Chờ xử lý", value: all.filter((o) => ["PAID", "RETURN_REQUESTED"].includes(o.status)).length },
      ]}
      cols={["Mã đơn", "Khách hàng", "Sản phẩm", "Tổng / ship", "Thanh toán", "Trạng thái", "Tạo lúc"]}
      rows={rows.map((o) => ({
        key: o.code,
        cells: [{ t: o.code, mono: true }, { t: o.customer, s: o.address }, o.items.map((i) => `${i.name} ×${i.qty}`).join(", "), { t: money(o.total), s: `Ship ${money(o.ship)}` }, o.payment, { badge: orderStatus(o.status) }, formatDateTime(o.created)],
        onClick: () => router.push(`/admin/cmsOrders/${o.code}`),
      }))}
      empty={!rows.length}
      note="Legacy CMS/PRO — phạm vi kế thừa cho Jujitsu chưa chốt (file 08). Màn giữ để không mất inventory."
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
        eyebrow="Hệ thống · Tài khoản admin"
        title="Tài khoản admin"
        subtitle="Chỉ có gán vai trò — page không có form tạo admin/mật khẩu."
        search={{ value: q, onChange: setQ, placeholder: "Tìm username" }}
        cols={["Username", "Họ tên", "Vai trò", "Trạng thái", "Tạo ngày"]}
        rows={rows.map((a) => ({
          key: a.username,
          cells: [{ t: a.username, mono: true }, a.full_name, { t: a.role, s: a.desc }, { badge: a.active ? { label: "Active", tone: "ok" } : { label: "Inactive", tone: "neutral" } }, formatDate(a.created)],
          onClick: () => setAssign(a.username),
          action: "Gán vai",
        }))}
        empty={false}
        note="Legacy CMS/PRO — phạm vi kế thừa cho Jujitsu chưa chốt (file 08). Màn giữ để không mất inventory."
      />
      {target && <AssignRoleModal admin={target} roles={roles.map((r) => r.name)} onClose={() => setAssign(null)} />}
    </>
  );
}
