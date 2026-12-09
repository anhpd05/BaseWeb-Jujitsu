"use client";

import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, IconButton, PageHeader, Scope, SignatureBand, Switch } from "@/components/ui";
import { useCurrentEvent } from "@/features/competition/events";
import { pad2, formatDateTime } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { Announcement } from "@/api/competition/announcements";
import { useAnnouncements, useDeleteAnnouncement, useMoveAnnouncement, usePushAnnouncement, useSetAnnouncementVisible } from "../hooks";
import { ANNOUNCEMENT_TYPES, PUSH_STATUS_BADGE, isImageUrl } from "../model";
import { AnnouncementFormModal } from "./AnnouncementFormModal";

type Dialog = { kind: "new" } | { kind: "edit" | "delete"; item: Announcement; position: number };

/** BTC-08 · Thông báo */
export function AnnouncementsView() {
  const { event, eventId } = useCurrentEvent();
  const { data: list = [], isPending, isError, refetch } = useAnnouncements(eventId);
  const setVisible = useSetAnnouncementVisible();
  const move = useMoveAnnouncement();
  const del = useDeleteAnnouncement();
  const push = usePushAnnouncement();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  const hidden = list.filter((n) => !n.isVisible).length;
  const pushed = list.filter((n) => n.pushStatus === "SENT").length;

  return (
    <Access perm={PERMS.ANNOUNCEMENTS_LIST}>
      <PageHeader
        eyebrow={
          <>
            Nội dung · <Scope>Giải: <span>{event?.name}</span></Scope>
          </>
        }
        title="Thông báo"
        subtitle="Soạn thông báo công khai của giải. Thứ tự trong danh sách là thứ tự hiển thị khi công khai; thông báo đang ẩn không công khai. Thông báo đẩy gửi tới máy của fan đang theo dõi giải trên app."
        actions={
          <Access perm={PERMS.ANNOUNCEMENTS_CREATE} hide>
            <Button variant="primary" size="lg" icon="plus" onClick={() => setDialog({ kind: "new" })}>
              {" Tạo thông báo"}
            </Button>
          </Access>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Thông báo", list.length, "ink"],
          ["Đang hiển thị", list.length - hidden, "green"],
          ["Đang ẩn", hidden, "amber"],
          ["Đã gửi đẩy", pushed, "ink"],
        ]}
      />
      {isError && (
        <Alert
          tone="err"
          action={
            <Button size="sm" onClick={() => refetch()}>
              Thử lại
            </Button>
          }
        >
          Không tải được danh sách thông báo.
        </Alert>
      )}
      <Card>
        {isPending && <EmptyState title="Đang tải thông báo…" />}
        {!isPending && !isError && list.length === 0 && (
          <EmptyState title="Chưa có thông báo">
            Tạo thông báo đầu tiên cho giải này.
            <Access perm={PERMS.ANNOUNCEMENTS_CREATE} hide>
              <Button variant="ghost" size="sm" icon="plus" onClick={() => setDialog({ kind: "new" })}>
                Tạo thông báo
              </Button>
            </Access>
          </EmptyState>
        )}
        <ol className="an-list">
          {list.map((n, i) => {
            const t = ANNOUNCEMENT_TYPES[n.type];
            const pos = pad2(i + 1);
            const pushBadge = PUSH_STATUS_BADGE[n.pushStatus];
            return (
              <li key={n.id} className={n.isVisible ? "an-row" : "an-row is-hidden"}>
                <div className="an-move">
                  <Access perm={PERMS.ANNOUNCEMENTS_UPDATE} hide>
                    <IconButton icon="up" label={`Chuyển lên: ${n.title}`} size={26} disabled={i === 0} onClick={() => move.mutate({ eventId, id: n.id, position: i })} />
                    <IconButton icon="down" label={`Chuyển xuống: ${n.title}`} size={26} disabled={i === list.length - 1} onClick={() => move.mutate({ eventId, id: n.id, position: i + 2 })} />
                  </Access>
                </div>
                <span className="an-pos">{pos}</span>
                <div className="thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element -- uploaded image */}
                  {isImageUrl(n.image) && <img src={n.image!} alt="" />}
                  <span>{n.image ? "ẢNH" : "KHÔNG ẢNH"}</span>
                </div>
                <div className="an-main">
                  <span className="an-type" style={{ color: t.color }}>
                    <i style={{ background: t.color }} />
                    {t.label}
                  </span>
                  <b className="an-title">{n.title}</b>
                  <p className="an-body">{n.body || "Thông báo chỉ có ảnh — không có nội dung chữ."}</p>
                  <small className="an-meta">
                    Tạo {formatDateTime(n.createdAt)}
                    {n.pushedAt && ` · Gửi đẩy ${formatDateTime(n.pushedAt)}`}
                  </small>
                </div>
                <div className="an-acts">
                  <Badge tone={pushBadge.tone}>{pushBadge.label}</Badge>
                  {n.pushStatus !== "SENT" && n.isVisible && (
                    <Access perm={PERMS.ANNOUNCEMENTS_PUSH} hide>
                      <Button variant="ghost" size="sm" icon="bell" loading={push.isPending && push.variables === n.id} onClick={() => push.mutate(n.id)}>
                        {n.pushStatus === "FAILED" ? "Gửi lại" : "Gửi đẩy"}
                      </Button>
                    </Access>
                  )}
                  <Access perm={PERMS.ANNOUNCEMENTS_UPDATE} hide>
                    <Switch on={n.isVisible} label={n.isVisible ? "Đang hiển thị" : "Đang ẩn"} onToggle={() => setVisible.mutate({ id: n.id, visible: !n.isVisible })} />
                    <IconButton icon="edit" label={`Sửa thông báo: ${n.title}`} onClick={() => setDialog({ kind: "edit", item: n, position: i + 1 })} />
                  </Access>
                  <Access perm={PERMS.ANNOUNCEMENTS_DELETE} hide>
                    <IconButton icon="trash" label={`Xóa thông báo: ${n.title}`} tone="red" onClick={() => setDialog({ kind: "delete", item: n, position: i + 1 })} />
                  </Access>
                </div>
              </li>
            );
          })}
        </ol>
      </Card>
      {dialog?.kind === "new" && <AnnouncementFormModal eventId={eventId} position={list.length + 1} onClose={close} />}
      {dialog?.kind === "edit" && <AnnouncementFormModal eventId={eventId} announcement={dialog.item} position={dialog.position} onClose={close} />}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Xóa thông báo"
          eyebrow={dialog.item.title}
          body={[`Thông báo “${dialog.item.title}” sẽ bị xóa khỏi nội dung công khai và không khôi phục được.`]}
          confirmLabel="Xóa thông báo"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate(dialog.item.id, { onSuccess: close })}
          onClose={close}
        />
      )}
    </Access>
  );
}
