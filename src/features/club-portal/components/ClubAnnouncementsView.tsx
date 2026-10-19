"use client";

import { useState } from "react";
import { Badge, Card, EmptyState, PageHeader, Tabs } from "@/components/ui";
import { AnnouncementBelt, AnnouncementDetailModal, ANNOUNCEMENT_TYPES, useAnnouncements, type Announcement } from "@/features/announcements";
import { useCurrentEvent } from "@/features/events";
import { formatDateTime } from "@/lib/format";
import type { AnnouncementType } from "@/types/domain";
import { ClubEventChips } from "./ClubEventChips";

/** CLB · Hoạt động & Thông báo: the visible announcements of the selected event. */
export function ClubAnnouncementsView() {
  const { eventId } = useCurrentEvent({ forClub: true });
  const { data = [] } = useAnnouncements(eventId);
  const [type, setType] = useState<AnnouncementType | "all">("all");
  const [open, setOpen] = useState<Announcement | null>(null);

  const list = data.filter((a) => a.isVisible).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  const rows = list.filter((a) => type === "all" || a.type === type);
  const types = Object.keys(ANNOUNCEMENT_TYPES) as AnnouncementType[];

  return (
    <>
      <ClubEventChips />
      <PageHeader tag="THÔNG BÁO" eyebrow="Thi đấu" title="Hoạt động & Thông báo" subtitle="Tin công khai từ BTC của giải đang chọn." />
      <AnnouncementBelt list={list} />
      <Tabs<AnnouncementType | "all">
        value={type}
        onChange={setType}
        items={[{ value: "all", label: "Tất cả", count: list.length }, ...types.map((k) => ({ value: k, label: ANNOUNCEMENT_TYPES[k].label, count: list.filter((a) => a.type === k).length }))]}
      />
      {list.length === 0 && (
        <Card>
          <EmptyState title="Chưa có thông báo">BTC chưa đăng tin cho giải này.</EmptyState>
        </Card>
      )}
      {list.length > 0 && rows.length === 0 && (
        <Card>
          <EmptyState>Không có thông báo thuộc loại này.</EmptyState>
        </Card>
      )}
      <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(320px,1fr))" }}>
        {rows.map((a) => {
          const t = ANNOUNCEMENT_TYPES[a.type];
          return (
            <button
              key={a.id}
              type="button"
              className="card scp-hover-1"
              style={{ textAlign: "left", cursor: "pointer", display: "flex", flexDirection: "column", padding: 0, font: "inherit", color: "inherit" }}
              onClick={() => setOpen(a)}
            >
              <div style={{ height: 6, width: "100%", background: t.color }} />
              {a.image && (
                <div className="thumb" style={{ width: "100%", height: 120, border: 0, borderRadius: 0 }}>
                  ẢNH ĐÍNH KÈM
                </div>
              )}
              <div style={{ padding: 16, display: "flex", flexDirection: "column", gap: 10, flex: 1, width: "100%" }}>
                <div className="row sb">
                  <span className="typel" style={{ color: t.color }}>
                    <i style={{ background: t.color }} />
                    <span>{t.label}</span>
                  </span>
                  {a === list[0] && <Badge tone="live">Mới nhất</Badge>}
                </div>
                <div style={{ fontFamily: "var(--f-display)", fontSize: 17.6, lineHeight: 1.15, textTransform: "uppercase", fontWeight: 700 }}>{a.title}</div>
                <div style={{ fontSize: 13, lineHeight: 1.55, color: "var(--ink2)", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" }}>
                  {a.body || "Thông báo chỉ có ảnh — không có nội dung chữ."}
                </div>
                <div style={{ marginTop: "auto", paddingTop: 10, borderTop: "1px solid var(--line2)", fontSize: 12, fontWeight: 600, color: "var(--muted)" }}>
                  {formatDateTime(a.createdAt)}
                  {" · Xem đầy đủ →"}
                </div>
              </div>
            </button>
          );
        })}
      </div>
      {open && <AnnouncementDetailModal announcement={open} onClose={() => setOpen(null)} />}
    </>
  );
}
