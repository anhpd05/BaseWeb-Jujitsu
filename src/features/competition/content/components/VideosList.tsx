"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { AdminList } from "@/components/patterns";
import { ConfirmDialog } from "@/components/ui";
import type { Video } from "@/api/competition/content";
import { useAthletes } from "@/features/competition/athletes";
import { useCan } from "@/context/AuthContext";
import { useEvents } from "@/features/competition/events";
import { formatDate, formatNumber } from "@/lib/format";
import { isNonEmptyString } from "@/lib/guards";
import { PERMS } from "@/lib/permissions";
import { useDeleteVideo, useVideos } from "../hooks";
import { VIDEO_CATEGORIES } from "../video-categories";

// Form chỉ tải khi mở lần đầu.
const VideoFormModal = dynamic(() => import("./VideoFormModal").then((m) => m.VideoFormModal), { ssr: false });

/** Nội dung · Video */
export function VideosList() {
  const { data: all = [], isLoading, isError, refetch } = useVideos();
  const { data: events = [] } = useEvents();
  const { data: athletes = [] } = useAthletes();
  const del = useDeleteVideo();
  const canCreate = useCan(PERMS.VIDEOS_CREATE);
  const canUpdate = useCan(PERMS.VIDEOS_UPDATE);
  const canDelete = useCan(PERMS.VIDEOS_DELETE);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [st, setSt] = useState("all");
  const [ft, setFt] = useState("all");
  const [dialog, setDialog] = useState<{ id: string | null } | null>(null);
  const [deleting, setDeleting] = useState<Video | null>(null);
  const key = q.trim().toLowerCase();
  const rows = useMemo(
    () =>
      all.filter(
        (v) =>
          (!key || v.title.toLowerCase().includes(key)) &&
          (cat === "all" || v.cat === cat) &&
          (st === "all" || String(v.active) === st) &&
          (ft === "all" || String(v.featured) === ft),
      ),
    [all, key, cat, st, ft],
  );
  return (
    <>
      <AdminList
        eyebrow="Tổng quan · Video"
        title="Video"
        subtitle="Thư viện video YouTube của giải. Mỗi video có thể gắn với một giải, một trận hoặc một VĐV."
        addLabel="Thêm video"
        onAdd={canCreate ? () => setDialog({ id: null }) : undefined}
        search={{
          value: q,
          onChange: setQ,
          label: "Tìm video",
          placeholder: "Tiêu đề video",
        }}
        filters={[
          {
            label: "Danh mục",
            value: cat,
            set: setCat,
            options: [
              ["all", "Mọi danh mục"],
              ...VIDEO_CATEGORIES.map((c) => [c, c] as [string, string]),
            ],
          },
          {
            label: "Trạng thái",
            value: st,
            set: setSt,
            options: [
              ["all", "Mọi trạng thái"],
              ["true", "Đang hiện"],
              ["false", "Đang ẩn"],
            ],
          },
          {
            label: "Nổi bật",
            value: ft,
            set: setFt,
            options: [
              ["all", "Tất cả"],
              ["true", "Chỉ video nổi bật"],
            ],
          },
        ]}
        filtered={!!key || cat !== "all" || st !== "all" || ft !== "all"}
        onReset={() => {
          setQ("");
          setCat("all");
          setSt("all");
          setFt("all");
        }}
        resetKey={`${key}|${cat}|${st}|${ft}`}
        loading={isLoading}
        error={isError}
        onRetry={() => refetch()}
        stats={[
          ["Video", all.length, "ink"],
          ["Đang hiện", all.filter((v) => v.active).length, "green"],
          ["Đang ẩn", all.filter((v) => !v.active).length, "amber"],
          ["Nổi bật", all.filter((v) => v.featured).length, "gold"],
        ]}
        cols={[
          "Video",
          "Danh mục",
          "Gắn với",
          "Trạng thái",
          "Nổi bật",
          { label: "Xuất bản", r: true },
          { label: "Lượt xem", r: true },
        ]}
        minWidth={1000}
        rows={rows.map((v) => {
          const event = v.eventId
            ? (events.find((e) => e.id === v.eventId)?.name ?? v.eventId)
            : null;
          const athlete = v.athleteId
            ? athletes.find((a) => a.id === v.athleteId)?.fullName
            : null;
          // Gắn với: giải, trận, VĐV — hiện mục nào có, không bắt buộc phải có giải.
          const links = [event, v.matchLabel && `Trận ${v.matchLabel}`, athlete].filter(isNonEmptyString);
          return {
            key: v.id,
            cells: [
              { t: v.title, s: <span title={v.url}>{v.url}</span> },
              v.cat,
              links.length ? { t: links[0], s: links.slice(1) } : "—",
              {
                badge: v.active
                  ? { label: "Đang hiện", tone: "ok" }
                  : { label: "Đang ẩn", tone: "neutral" },
              },
              v.featured ? { badge: { label: "Nổi bật", tone: "ink" } } : "—",
              { t: formatDate(v.publish), s: `Tạo ${formatDate(v.created)}` },
              { t: formatNumber(v.views), num: true },
            ],
            onClick: canUpdate ? () => setDialog({ id: v.id }) : undefined,
            deleteLabel: `Xóa video “${v.title}”`,
            onDelete: canDelete
              ? () => setDeleting(v)
              : undefined,
          };
        })}
        emptyTitle="Chưa có video"
        emptyHint="Thêm video YouTube đầu tiên vào thư viện."
      />
      {dialog && (
        <VideoFormModal
          video={all.find((v) => v.id === dialog.id) ?? null}
          count={all.length}
          onClose={() => setDialog(null)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Xóa video"
          eyebrow={deleting.title}
          body={["Xóa video khỏi thư viện nội dung. Thao tác không hoàn tác."]}
          confirmLabel="Xóa video"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate(deleting.id, { onSettled: () => setDeleting(null) })}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
