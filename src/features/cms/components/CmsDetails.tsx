"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ConfirmDialog, Tabs, useToast } from "@/components/ui";
import { formatDate } from "@/lib/format";
import { ORDER_NEXT, weightClasses } from "../api";
import {
  useAddVariant,
  useCatalogReferee,
  useDeleteVariant,
  useLeague,
  useMoveProMatch,
  useOrder,
  useProAthlete,
  useProduct,
  useProEvent,
  useProMatch,
  useSaveCatalogReferee,
  useSaveLeague,
  useSaveProAthlete,
  useSaveProMatchResult,
  useTransitionOrder,
  useUpdateProEvent,
  useUpdateProduct,
  useUpdateVariant,
} from "../hooks";
import { money, orderStatus, PRO_EVENT_STATUS, PRO_MATCH_STATUS } from "../model";
import { CmsDetail } from "./CmsPage";
import { CmsFormModal, type CmsField } from "./CmsFormModal";

const addVariantFields: CmsField[] = [{ key: "name", label: "Tên", required: true }, { key: "price", label: "Giá", type: "number" }, { key: "qty", label: "Số lượng", type: "number" }];
const num = (v: unknown) => (v === "" || v == null ? 0 : +(v as string));
type Form = { title: string; fields: CmsField[]; run: (v: Record<string, string | boolean | null>) => void; loading?: boolean };

/** Shared open/close state for the one form dialog a detail page can show. */
function useForm() {
  const [form, setForm] = useState<Form | null>(null);
  const node = form && <CmsFormModal title={form.title} fields={form.fields} loading={form.loading} onClose={() => setForm(null)} onSubmit={(v) => form.run(v)} />;
  return { open: setForm, close: () => setForm(null), node };
}

export function ProAthleteDetail({ id }: { id: number }) {
  const router = useRouter();
  const { data } = useProAthlete(id);
  const save = useSaveProAthlete();
  const f = useForm();
  if (!data) return null;
  const a = data.athlete;
  const WC = weightClasses();
  return (
    <>
      <CmsDetail
        backLabel="VĐV PRO"
        onBack={() => router.push("/admin/cmsAthletes")}
        kanji="VĐV"
        eyebrow={`"${a.nickname}" · ${a.weight_class}`}
        title={a.full_name}
        sections={[
          { title: "Thể chất", items: [["Năm sinh", `${a.birth_year} (${2026 - a.birth_year} tuổi)`], ["Giới", a.gender], ["Chiều cao", `${a.height_cm} cm`], ["Cân nặng", `${a.weight_kg} kg`], ["Sải tay", `${a.reach_cm} cm`]] },
          { title: "Thi đấu", items: [["Hạng cân", a.weight_class], ["Rank", `#${a.rank}`], ["CLB", a.club], ["Quốc tịch", a.nationality], ["Thành tích", `${a.w} thắng · ${a.l} thua · ${a.d} hòa`]] },
        ]}
        tables={[
          {
            title: "Lịch sử trận",
            cols: ["Event", "Đối thủ", "Góc", "Kết quả", "Ngày", "Phương thức"],
            empty: !data.history.length,
            rows: data.history.map((h, i) => ({
              key: i,
              cells: [h.event, { t: h.opponent, s: h.opponentClub }, h.corner, { badge: h.result === "win" ? { label: "Thắng", tone: "ok" } : h.result === "loss" ? { label: "Thua", tone: "red" } : { label: "Chưa đấu", tone: "blue" } }, h.start, h.method],
            })),
          },
        ]}
        actions={[
          {
            label: "Sửa hồ sơ",
            onClick: () =>
              f.open({
                title: "Sửa VĐV PRO",
                fields: [
                  { key: "full_name", label: "Họ tên", value: a.full_name, required: true },
                  { key: "nickname", label: "Nickname", value: a.nickname },
                  { key: "weight_class", label: "Hạng cân", type: "select", options: WC, value: a.weight_class },
                  { key: "height_cm", label: "Chiều cao (cm)", type: "number", value: a.height_cm },
                  { key: "weight_kg", label: "Cân nặng (kg)", type: "number", value: a.weight_kg },
                  { key: "reach_cm", label: "Sải tay (cm)", type: "number", value: a.reach_cm },
                ],
                run: (v) => save.mutate({ id: a.id, input: { full_name: v.full_name as string, nickname: v.nickname as string, weight_class: v.weight_class as string, height_cm: num(v.height_cm), weight_kg: num(v.weight_kg), reach_cm: num(v.reach_cm) } }, { onSuccess: f.close }),
              }),
          },
        ]}
      />
      {f.node}
    </>
  );
}

export function LeagueDetail({ id }: { id: number }) {
  const router = useRouter();
  const { data } = useLeague(id);
  const save = useSaveLeague();
  const f = useForm();
  if (!data) return null;
  const { league: l, events } = data;
  return (
    <>
      <CmsDetail
        backLabel="Hệ thống giải"
        onBack={() => router.push("/admin/cmsLeagues")}
        kanji="GIẢI ĐẤU"
        eyebrow={`League #${l.id}`}
        title={l.name}
        sections={[{ title: "Thông tin", items: [["Cập nhật", formatDate(l.updated)], ["Số event", String(events.length)]] }]}
        tables={[
          {
            title: "Event thuộc league",
            cols: ["Event", "Bắt đầu", "Địa điểm", "Trạng thái"],
            empty: !events.length,
            rows: events.map((e) => ({ key: e.id, cells: [e.name, e.start, e.location, { badge: PRO_EVENT_STATUS[e.status] }], onClick: () => router.push(`/admin/cmsEvents/${e.id}`) })),
          },
        ]}
        actions={[
          {
            label: "Sửa league",
            onClick: () =>
              f.open({
                title: "Sửa league",
                fields: [{ key: "name", label: "Tên", value: l.name, required: true }, { key: "logo", label: "Logo", type: "upload" }],
                run: (v) => save.mutate({ id: l.id, name: v.name as string }, { onSuccess: f.close }),
              }),
          },
        ]}
      />
      {f.node}
    </>
  );
}

export function ProEventDetail({ id }: { id: number }) {
  const router = useRouter();
  const toast = useToast();
  const { data: e } = useProEvent(id);
  const move = useMoveProMatch();
  const update = useUpdateProEvent();
  const f = useForm();
  if (!e) return null;
  const ms = [...e.matches].sort((a, b) => a.order - b.order);
  const names = [...new Set(e.matches.flatMap((m) => [m.red.full_name, m.blue.full_name]))];
  return (
    <>
      <CmsDetail
        backLabel="Event PRO"
        onBack={() => router.push("/admin/cmsEvents")}
        kanji="TRẬN ĐẤU"
        eyebrow={`${e.league} · ${e.start}`}
        title={e.name}
        sections={[{ title: "Thông tin", items: [["Địa điểm", e.location], ["Địa chỉ", e.address], ["Trạng thái", e.status]] }]}
        tables={[
          {
            title: "Trận trong event (kéo để đổi thứ tự)",
            cols: ["Thứ tự", "Góc đỏ", "Góc xanh", "Hạng cân", "Trạng thái", ""],
            reorder: true,
            rows: ms.map((m) => ({
              key: m.id,
              cells: [{ t: String(m.order), num: true }, { t: m.red.full_name, s: m.red.club }, { t: m.blue.full_name, s: m.blue.club }, m.wc, { badge: PRO_MATCH_STATUS[m.status] }, ""],
              onUp: () => move.mutate({ eventId: e.id, matchId: m.id, dir: -1 }),
              onDown: () => move.mutate({ eventId: e.id, matchId: m.id, dir: 1 }),
              onClick: () => router.push(`/admin/cmsEvents/${e.id}/${m.id}`),
            })),
          },
        ]}
        actions={[
          {
            label: "Thêm trận",
            onClick: () =>
              f.open({
                title: "Thêm trận PRO",
                fields: [
                  { key: "red", label: "Góc đỏ", type: "select", options: names, required: true },
                  { key: "blue", label: "Góc xanh", type: "select", options: names, required: true },
                  { key: "wc", label: "Hạng cân", type: "select", options: weightClasses() },
                ],
                run: () => {
                  f.close();
                  toast("Đã thêm trận (mô phỏng).");
                },
              }),
          },
          {
            label: "Sửa event",
            onClick: () =>
              f.open({
                title: "Sửa event PRO",
                fields: [{ key: "name", label: "Tên", value: e.name, required: true }, { key: "location", label: "Địa điểm", value: e.location }, { key: "address", label: "Địa chỉ", value: e.address }],
                run: (v) => update.mutate({ id: e.id, input: { name: v.name as string, location: v.location as string, address: v.address as string } }, { onSuccess: f.close }),
              }),
          },
        ]}
      />
      {f.node}
    </>
  );
}

export function ProMatchDetail({ eventId, matchId }: { eventId: number; matchId: string }) {
  const router = useRouter();
  const toast = useToast();
  const { data } = useProMatch(eventId, matchId);
  const save = useSaveProMatchResult();
  const f = useForm();
  if (!data) return null;
  const { event: e, match: m, referee } = data;
  return (
    <>
      <CmsDetail
        backLabel={e.name}
        onBack={() => router.push(`/admin/cmsEvents/${e.id}`)}
        kanji="TRẬN ĐẤU"
        eyebrow={`Trận PRO · ${e.name}`}
        title={`${m.red.full_name} vs ${m.blue.full_name}`}
        sections={[
          { title: "Trận", items: [["Discipline", "MMA"], ["Hạng cân", m.wc], ["Giới", m.red.gender], ["Trạng thái", m.status], ["Góc thắng", m.win ?? "—"], ["Phương thức", m.method || "—"], ["Trọng tài", referee]] },
          { title: "Media", items: [["Banner trận", "Chưa tải"], ["Ảnh góc đỏ / xanh", "Chưa tải / Chưa tải"], ["Video faceoff", "—"], ["Fullfight / highlight", "—"]] },
          { title: "Huấn luyện viên", items: [["SelectCoach", "Placeholder trong source — chưa có quản lý coach"]] },
        ]}
        actions={[
          {
            label: "Sửa kết quả (form CMS)",
            onClick: () =>
              f.open({
                title: "Kết quả trận PRO",
                fields: [
                  { key: "win", label: "Góc thắng", type: "select", options: ["RED", "BLUE", "DRAW"] },
                  { key: "method", label: "Phương thức", type: "select", options: ["KO", "TKO", "SUB", "DECISION", "DRAW", "NC"] },
                  { key: "round", label: "Hiệp", type: "number" },
                  { key: "time", label: "Thời gian" },
                  { key: "desc", label: "Mô tả", type: "textarea" },
                ],
                run: (v) => save.mutate({ eventId: e.id, matchId: m.id, input: { win: (v.win as "RED" | "BLUE" | "DRAW") || "DRAW", method: v.method as string } }, { onSuccess: f.close }),
              }),
          },
          {
            label: "Tải media",
            onClick: () =>
              f.open({
                title: "Media trận",
                fields: [
                  { key: "banner", label: "Banner", type: "upload" },
                  { key: "red", label: "Ảnh góc đỏ", type: "upload" },
                  { key: "blue", label: "Ảnh góc xanh", type: "upload" },
                  { key: "faceoff", label: "Link video faceoff" },
                  { key: "full", label: "Link fullfight" },
                  { key: "hl", label: "Link highlight" },
                ],
                run: () => {
                  f.close();
                  toast("Đã lưu media.");
                },
              }),
          },
        ]}
      />
      {f.node}
    </>
  );
}

export function CatalogRefereeDetail({ id }: { id: number }) {
  const router = useRouter();
  const { data: r } = useCatalogReferee(id);
  const save = useSaveCatalogReferee();
  const f = useForm();
  if (!r) return null;
  return (
    <>
      <CmsDetail
        backLabel="Trọng tài (catalog)"
        onBack={() => router.push("/admin/cmsRefs")}
        kanji="TRỌNG TÀI"
        eyebrow={`Catalog #${r.id}`}
        title={r.full_name}
        sections={[
          { title: "Hồ sơ", items: [["Năm sinh", `${r.birth_year} (${2026 - (r.birth_year ?? 0)} tuổi)`], ["Cấp", r.level], ["Quốc tịch", r.nationality], ["Đơn vị gốc", r.unitName ?? "Chưa có đơn vị"]] },
          { title: "Lịch sử giải", items: [["Ghi chú", "Có heading lịch sử trong source nhưng chưa chứng minh có toàn bộ lịch sử phân công TTTC."]] },
        ]}
        actions={[
          {
            label: "Sửa",
            onClick: () =>
              f.open({
                title: "Sửa trọng tài",
                fields: [
                  { key: "full_name", label: "Họ tên", value: r.full_name, required: true },
                  { key: "level", label: "Cấp", type: "select", options: ["Quốc tế", "Quốc gia", "Cấp 1", "Cấp 2"], value: r.level },
                  { key: "nationality", label: "Quốc tịch", value: r.nationality },
                ],
                run: (v) => save.mutate({ id: r.id, input: { full_name: v.full_name as string, level: v.level as string, nationality: v.nationality as string } }, { onSuccess: f.close }),
              }),
          },
        ]}
      />
      {f.node}
    </>
  );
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
      <CmsDetail
        backLabel="Sản phẩm"
        onBack={() => router.push("/admin/cmsProducts")}
        kanji="SẢN PHẨM"
        eyebrow={`Sản phẩm #${p.id}`}
        title={p.name}
        sections={[
          { title: "Dòng sản phẩm", items: [["Giá mặc định", money(p.price)], ["Giá hiển thị", money(p.display)], ["Tuỳ chọn", "Size"], ["Thông số", "Chất liệu: cotton dày"]] },
          { title: "Tồn kho", items: [["SKU", String(p.variants.length)], ["Tổng tồn", String(p.variants.reduce((n, v) => n + v.qty, 0))], ["Hết hàng", String(p.variants.filter((v) => !v.qty).length)]] },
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
                { t: String(v.qty), num: true, badge: v.qty === 0 ? { label: "Hết hàng", tone: "red" } : v.qty < 5 ? { label: "Sắp hết", tone: "pending" } : undefined },
                { t: String(v.sold), num: true },
                { badge: v.active ? { label: "Active", tone: "ok" } : { label: "Inactive", tone: "neutral" } },
                "",
              ],
              onDelete: () => del.mutate({ id: p.id, name: v.name }),
              onClick: () =>
                f.open({
                  title: `Sửa biến thể ${v.name}`,
                  fields: [{ key: "qty", label: "Số lượng", type: "number", value: v.qty }, { key: "price", label: "Giá", type: "number", value: v.price }, { key: "active", label: "Đang bán", type: "switch", value: v.active }],
                  run: (o) => upd.mutate({ id: p.id, name: v.name, input: { qty: num(o.qty), price: num(o.price), active: !!o.active } }, { onSuccess: f.close }),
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
                run: (o) => add.mutate({ id: p.id, input: { name: o.name as string, price: num(o.price), qty: num(o.qty) } }, { onSuccess: f.close }),
              }),
          },
          {
            label: "Sửa dòng sản phẩm",
            onClick: () =>
              f.open({
                title: "Sửa dòng sản phẩm",
                fields: [{ key: "name", label: "Tên", value: p.name, required: true }, { key: "price", label: "Giá mặc định", type: "number", value: p.price }, { key: "display", label: "Giá hiển thị", type: "number", value: p.display }],
                run: (o) => update.mutate({ id: p.id, input: { name: o.name as string, price: num(o.price), display: num(o.display) } }, { onSuccess: f.close }),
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
  const go = useTransitionOrder();
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!o) return null;
  const next = ORDER_NEXT[o.status] ?? [];
  const items: [string, string][] = [["Phương thức", o.payment], ["Phí ship", money(o.ship)], ["Tổng", money(o.total)], ["Mã VTP", o.vtp || "—"]];
  if (o.reason) items.push(["Lý do", o.reason]);
  return (
    <>
      <CmsDetail
        backLabel="Đơn hàng"
        onBack={() => router.push("/admin/cmsOrders")}
        kanji="ĐƠN HÀNG"
        eyebrow={`Đơn hàng · ${orderStatus(o.status).label}`}
        title={o.code}
        transitions={next.map((t) => ({ label: `→ ${orderStatus(t).label}`, onClick: () => setConfirm(t) }))}
        sections={[
          { title: "Khách hàng", items: [["Tên", o.customer], ["Liên hệ", o.phone], ["Địa chỉ", o.address]] },
          { title: "Thanh toán", items },
        ]}
        tables={[
          {
            title: "Sản phẩm",
            cols: ["Sản phẩm", "Số lượng", "Đơn giá", "Thành tiền"],
            rows: o.items.map((i, k) => ({ key: k, cells: [{ t: i.name, img: true }, { t: String(i.qty), num: true }, money(i.price), money(i.qty * i.price)] })),
          },
        ]}
      />
      {confirm && (
        <ConfirmDialog
          title="Chuyển trạng thái đơn"
          eyebrow={o.code}
          confirmLabel="Xác nhận"
          loading={go.isPending}
          body={[`${orderStatus(o.status).label} → ${orderStatus(confirm).label}.`, "Chỉ các chuyển trạng thái có trong source được hiển thị."]}
          onClose={() => setConfirm(null)}
          onConfirm={() => go.mutate({ code: o.code, to: confirm, label: orderStatus(confirm).label }, { onSuccess: () => setConfirm(null) })}
        />
      )}
    </>
  );
}
