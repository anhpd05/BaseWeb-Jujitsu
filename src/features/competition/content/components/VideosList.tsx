"use client";

import { useState } from "react";
import { AdminList, ConfirmActionDialog, filterSelect as sel, type ConfirmAction as Confirm } from "@/components/patterns";
import { useAthletes } from "@/features/competition/athletes";
import { useEvents } from "@/features/competition/events";
import { formatDate } from "@/lib/format";
import { useDeleteVideo, useVideos } from "../hooks";
import { VideoFormModal } from "./VideoFormModal";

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
  const rows = all.filter(
    (v) =>
      (!q || v.title.toLowerCase().includes(q.toLowerCase())) &&
      (cat === "all" || v.cat === cat) &&
      (st === "all" || String(v.active) === st) &&
      (ft === "all" || String(v.featured) === ft),
  );
  return (
    <>
      <AdminList
        kanji="VIDEO"
        eyebrow="CMS · Video"
        title="Video"
        subtitle="Nội dung của giải (module nội dung thuộc competition): video có thể gắn với giải, VĐV, trận dùng chung."
        addLabel="Thêm video"
        onAdd={() => setDialog({ id: null })}
        search={{ value: q, onChange: setQ, placeholder: "Tìm tiêu đề" }}
        filters={[
          sel(cat, setCat, [["all", "Mọi danh mục"], ...["Full fight", "Highlight", "Hướng dẫn", "Phỏng vấn", "Faceoff"].map((c) => [c, c] as [string, string])]),
          sel(st, setSt, [
            ["all", "Mọi trạng thái"],
            ["true", "Đang hiện"],
            ["false", "Đang ẩn"],
          ]),
          sel(ft, setFt, [
            ["all", "Nổi bật: tất cả"],
            ["true", "Nổi bật"],
          ]),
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
            {
              badge: v.active ? { label: "Đang hiện", tone: "ok" } : { label: "Đang ẩn", tone: "neutral" },
            },
            v.featured ? { badge: { label: "Nổi bật", tone: "ink" } } : "—",
            { t: formatDate(v.publish), s: `Tạo ${formatDate(v.created)}` },
            { t: v.views.toLocaleString("vi-VN"), num: true },
          ],
          onClick: () => setDialog({ id: v.id }),
          onDelete: () =>
            setConfirm({
              title: "Xóa video",
              eyebrow: v.title,
              body: "Xóa video khỏi thư viện CMS.",
              ok: "Xóa",
              run: () => del.mutate(v.id),
            }),
        }))}
        empty={!rows.length}
      />
      {dialog && <VideoFormModal video={all.find((v) => v.id === dialog.id) ?? null} count={all.length} onClose={() => setDialog(null)} />}
      <ConfirmActionDialog c={confirm} onClose={() => setConfirm(null)} />
    </>
  );
}
