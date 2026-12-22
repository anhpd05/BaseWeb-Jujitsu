"use client";

import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { AdminList } from "@/components/patterns";
import { ConfirmDialog, IconButton, Switch } from "@/components/ui";
import type { Banner } from "@/api/competition/banners";
import { useCan } from "@/context/AuthContext";
import { formatDateTime } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import { useBanners, useDeleteBanner, useMoveBanner, useToggleBanner } from "../hooks";
import { bannerState } from "../model";

// Form chỉ tải khi mở lần đầu.
const BannerFormModal = dynamic(() => import("./BannerFormModal").then((m) => m.BannerFormModal), { ssr: false });

/** Nút trong một dòng bấm được: chặn click để không mở form sửa của dòng. */
const Inline = ({ children }: { children: ReactNode }) => (
  <span className="row" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
    {children}
  </span>
);

/** Khoảng thời gian hiện của banner, "—" là không giới hạn. */
const period = (b: Banner) => (!b.startsAt && !b.endsAt ? "Luôn hiện" : `${b.startsAt ? formatDateTime(b.startsAt) : "…"} → ${b.endsAt ? formatDateTime(b.endsAt) : "…"}`);

/** Nội dung · Banner trang chủ app và web. */
export function BannersList() {
  const { data: all = [], isLoading, isError, refetch } = useBanners();
  const del = useDeleteBanner();
  const move = useMoveBanner();
  const toggle = useToggleBanner();
  const canCreate = useCan(PERMS.BANNERS_CREATE);
  const canUpdate = useCan(PERMS.BANNERS_UPDATE);
  const canDelete = useCan(PERMS.BANNERS_DELETE);
  const [dialog, setDialog] = useState<{ id: string | null } | null>(null);
  const [deleting, setDeleting] = useState<Banner | null>(null);
  const [q, setQ] = useState("");
  const [st, setSt] = useState("all");
  const now = new Date();
  const states = all.map((b) => bannerState(b, now));
  const key = q.trim().toLowerCase();
  // Giữ vị trí gốc của từng banner: nút lên/xuống tính theo thứ tự cả danh sách, không theo danh sách đã lọc.
  const rows = all.map((b, i) => ({ b, i, state: states[i] })).filter(({ b, state }) => (!key || b.title.toLowerCase().includes(key)) && (st === "all" || String(state.live) === st));
  const busy = move.isPending || toggle.isPending;
  return (
    <>
      <AdminList
        eyebrow="Tổng quan · Banner"
        title="Banner"
        subtitle="Ảnh chạy ở đầu trang chủ app và web. Thứ tự trong bảng là thứ tự hiện; bấm vào dòng để sửa."
        addLabel="Thêm banner"
        onAdd={canCreate ? () => setDialog({ id: null }) : undefined}
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        search={{ value: q, onChange: setQ, label: "Tìm banner", placeholder: "Tiêu đề banner" }}
        filters={[
          {
            label: "Trạng thái",
            value: st,
            set: setSt,
            options: [
              ["all", "Mọi trạng thái"],
              ["true", "Đang hiện"],
              ["false", "Không hiện"],
            ],
          },
        ]}
        filtered={!!key || st !== "all"}
        onReset={() => {
          setQ("");
          setSt("all");
        }}
        resetKey={`${key}|${st}`}
        stats={[
          ["Banner", all.length, "ink"],
          ["Đang hiện", states.filter((s) => s.live).length, "green"],
          ["Không hiện", states.filter((s) => !s.live).length, "amber"],
        ]}
        cols={["Thứ tự", "Ảnh", "Banner", "Thời gian hiện", "Trạng thái", "Bật"]}
        minWidth={960}
        rows={rows.map(({ b, i, state }) => ({
          key: b.id,
          cells: [
            {
              t: canUpdate ? (
                <Inline>
                  <IconButton icon="up" label={`Đưa “${b.title}” lên`} disabled={busy || i === 0} onClick={() => move.mutate({ id: b.id, position: i })} />
                  <IconButton icon="down" label={`Đưa “${b.title}” xuống`} disabled={busy || i === all.length - 1} onClick={() => move.mutate({ id: b.id, position: i + 2 })} />
                </Inline>
              ) : (
                i + 1
              ),
            },
            {
              // eslint-disable-next-line @next/next/no-img-element -- ảnh Cloudinary, không qua next/image
              t: <img src={b.imageUrl} alt="" style={{ width: 120, aspectRatio: "16 / 9", objectFit: "cover", display: "block" }} />,
            },
            { t: b.title, s: b.linkUrl ?? "Không có link" },
            period(b),
            { badge: { label: state.label, tone: state.tone } },
            {
              t: (
                <Inline>
                  <Switch on={b.active} label="" aria-label={`Bật banner “${b.title}”`} disabled={!canUpdate || busy} onToggle={() => toggle.mutate({ id: b.id, active: !b.active })} />
                </Inline>
              ),
            },
          ],
          onClick: canUpdate ? () => setDialog({ id: b.id }) : undefined,
          deleteLabel: `Xóa banner “${b.title}”`,
          onDelete: canDelete ? () => setDeleting(b) : undefined,
        }))}
        emptyTitle="Chưa có banner"
        emptyHint="Thêm banner đầu tiên cho trang chủ app và web."
      />
      {dialog && <BannerFormModal banner={all.find((b) => b.id === dialog.id) ?? null} onClose={() => setDialog(null)} />}
      {deleting && (
        <ConfirmDialog
          title="Xóa banner"
          eyebrow={deleting.title}
          body={["Banner thôi hiện trên app và web ngay. Thao tác không hoàn tác."]}
          confirmLabel="Xóa banner"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate(deleting.id, { onSettled: () => setDeleting(null) })}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
