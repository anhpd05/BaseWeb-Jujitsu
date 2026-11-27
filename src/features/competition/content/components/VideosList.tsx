"use client";

import { useState } from "react";
import { AdminList, ConfirmActionDialog, type ConfirmAction as Confirm } from "@/components/patterns";
import { useAthletes } from "@/features/competition/athletes";
import { useEvents } from "@/features/competition/events";
import { formatDate } from "@/lib/format";
import { useDeleteVideo, useVideos } from "../hooks";
import { VIDEO_CATEGORIES, VideoFormModal } from "./VideoFormModal";

/** Nội dung · Video */
export function VideosList() {
  const { data: all = [], isLoading, isError, refetch } = useVideos();
  const { data: events = [] } = useEvents();
  const { data: athletes = [] } = useAthletes();
  const del = useDeleteVideo();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [st, setSt] = useState("all");
  const [ft, setFt] = useState("all");
  const [dialog, setDialog] = useState<{ id: number | null } | null>(null);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const key = q.trim().toLowerCase();
  const rows = all.filter(
    (v) => (!key || v.title.toLowerCase().includes(key)) && (cat === "all" || v.cat === cat) && (st === "all" || String(v.active) === st) && (ft === "all" || String(v.featured) === ft),
  );
  return (
    <>
      <AdminList
        eyebrow="Nội dung · Video"
        title="Video"
        subtitle="Thư viện video YouTube của giải. Mỗi video có thể gắn với một giải, một trận hoặc một VĐV."
        addLabel="Thêm video"
        onAdd={() => setDialog({ id: null })}
        search={{ value: q, onChange: setQ, label: "Tìm video", placeholder: "Tiêu đề video" }}
        filters={[
          { label: "Danh mục", value: cat, set: setCat, options: [["all", "Mọi danh mục"], ...VIDEO_CATEGORIES.map((c) => [c, c] as [string, string])] },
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
        cols={["Video", "Danh mục", "Gắn với", "Trạng thái", "Nổi bật", { label: "Xuất bản", r: true }, { label: "Lượt xem", r: true }]}
        minWidth={1000}
        rows={rows.map((v) => {
          const event = v.eventId ? (events.find((e) => e.id === v.eventId)?.name ?? v.eventId) : null;
          const athlete = v.athleteId ? athletes.find((a) => a.id === v.athleteId)?.fullName : null;
          return {
            key: v.id,
            cells: [
              { t: v.title, s: v.url },
              v.cat,
              event ? { t: event, s: [v.matchLabel && `Trận ${v.matchLabel}`, athlete].filter(Boolean) } : "—",
              { badge: v.active ? { label: "Đang hiện", tone: "ok" } : { label: "Đang ẩn", tone: "neutral" } },
              v.featured ? { badge: { label: "Nổi bật", tone: "ink" } } : "—",
              { t: formatDate(v.publish), s: `Tạo ${formatDate(v.created)}` },
              { t: v.views.toLocaleString("vi-VN"), num: true },
            ],
            onClick: () => setDialog({ id: v.id }),
            deleteLabel: `Xóa video “${v.title}”`,
            onDelete: () =>
              setConfirm({
                title: "Xóa video",
                eyebrow: v.title,
                body: "Xóa video khỏi thư viện nội dung. Thao tác không hoàn tác.",
                ok: "Xóa video",
                run: () => del.mutate(v.id),
              }),
          };
        })}
        emptyTitle="Chưa có video"
        emptyHint="Thêm video YouTube đầu tiên vào thư viện."
      />
      {dialog && <VideoFormModal video={all.find((v) => v.id === dialog.id) ?? null} count={all.length} onClose={() => setDialog(null)} />}
      <ConfirmActionDialog c={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}
