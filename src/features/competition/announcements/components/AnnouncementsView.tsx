"use client";

import { useState } from "react";
import { Button, Card, ConfirmDialog, EmptyState, Icon, IconButton, PageHeader, Scope, Switch } from "@/components/ui";
import { useCurrentEvent } from "@/features/competition/events";
import { pad2, formatDateTime } from "@/lib/format";
import type { Announcement } from "@/api/competition/announcements";
import { useAnnouncements, useDeleteAnnouncement, useMoveAnnouncement, useSetAnnouncementVisible } from "../hooks";
import { ANNOUNCEMENT_TYPES, isImageUrl } from "../model";
import { AnnouncementBelt } from "./AnnouncementBelt";
import { AnnouncementFormModal } from "./AnnouncementFormModal";

type Dialog = { kind: "new" } | { kind: "edit" | "delete"; item: Announcement; position: number };

/** BTC-08 · Thông báo */
export function AnnouncementsView() {
  const { event, eventId } = useCurrentEvent();
  const { data: list = [] } = useAnnouncements(eventId);
  const setVisible = useSetAnnouncementVisible();
  const move = useMoveAnnouncement();
  const del = useDeleteAnnouncement();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);

  return (
    <>
      <PageHeader
        tag="THÔNG BÁO"
        eyebrow={
          <>
            Nội dung · <Scope>Giải: <span>{event?.name}</span></Scope>
          </>
        }
        title="Thông báo"
        subtitle={`${list.length} thông báo · ${list.filter((n) => !n.isVisible).length} đang ẩn. Thứ tự dưới đây là thứ tự hiển thị khi công khai; tin ẩn không công khai.`}
        actions={
          <Button variant="primary" size="lg" icon="plus" onClick={() => setDialog({ kind: "new" })}>
            {" Tạo thông báo"}
          </Button>
        }
      />
      <AnnouncementBelt list={list} />
      <Card>
        {list.length === 0 && <EmptyState title="Chưa có thông báo">Tạo thông báo đầu tiên cho giải này.</EmptyState>}
        {list.map((n, i) => {
          const t = ANNOUNCEMENT_TYPES[n.type];
          const pos = pad2(i + 1);
          return (
            <div key={n.id} className="lrow" style={{ opacity: n.isVisible ? 1 : 0.55, alignItems: "flex-start" }}>
              <div className="stack" style={{ gap: 2, alignItems: "center" }}>
                <IconButton icon="up" label="Lên" size={26} style={{ height: 22 }} disabled={i === 0} onClick={() => move.mutate({ eventId, id: n.id, dir: -1 })} />
                <span style={{ color: "var(--ghost)", display: "flex", cursor: "grab" }} title="Kéo để sắp xếp">
                  <Icon name="grip" />
                </span>
                <IconButton icon="down" label="Xuống" size={26} style={{ height: 22 }} disabled={i === list.length - 1} onClick={() => move.mutate({ eventId, id: n.id, dir: 1 })} />
              </div>
              <span className="num" style={{ fontFamily: "var(--f-display)", fontSize: 17.6, color: "var(--ghost)", width: 30, fontWeight: 700 }}>
                {pos}
              </span>
              <div className="thumb">
                {/* eslint-disable-next-line @next/next/no-img-element -- uploaded image */}
                {isImageUrl(n.image) && <img src={n.image!} alt="" />}
                <span>{n.image ? "ẢNH" : "KHÔNG ẢNH"}</span>
              </div>
              <div className="grow stack" style={{ gap: 4 }}>
                <span className="typel" style={{ color: t.color }}>
                  <i style={{ background: t.color }} />
                  <span>{t.label}</span>
                  {" · "}
                  <span>{n.type}</span>
                </span>
                <div style={{ fontSize: 14.5, fontWeight: 700 }}>{n.title}</div>
                <div style={{ fontSize: 12.5, color: "var(--muted)", lineHeight: 1.45, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                  {n.body || "Thông báo chỉ có ảnh — không có nội dung chữ."}
                </div>
                <div style={{ fontSize: 11.5, color: "var(--faint)" }}>
                  Tạo {formatDateTime(n.createdAt)} · vị trí hiển thị {pos}
                </div>
              </div>
              <div className="row" style={{ flexWrap: "nowrap" }}>
                <Switch on={n.isVisible} label={n.isVisible ? "Đang hiển thị" : "Đang ẩn"} onToggle={() => setVisible.mutate({ id: n.id, visible: !n.isVisible })} />
                <IconButton icon="edit" label="Sửa" onClick={() => setDialog({ kind: "edit", item: n, position: i + 1 })} />
                <IconButton icon="trash" label="Xóa" tone="red" onClick={() => setDialog({ kind: "delete", item: n, position: i + 1 })} />
              </div>
            </div>
          );
        })}
      </Card>
      {dialog?.kind === "new" && <AnnouncementFormModal eventId={eventId} position={list.length + 1} onClose={close} />}
      {dialog?.kind === "edit" && <AnnouncementFormModal eventId={eventId} announcement={dialog.item} position={dialog.position} onClose={close} />}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Xóa thông báo"
          eyebrow={dialog.item.title}
          body={["Thông báo sẽ bị xóa khỏi nội dung công khai và không khôi phục được."]}
          confirmLabel="Xóa thông báo"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate(dialog.item.id, { onSuccess: close })}
          onClose={close}
        />
      )}
    </>
  );
}
