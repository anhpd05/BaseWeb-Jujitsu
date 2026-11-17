"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, ConfirmDialog, EmptyState, Icon, IconButton, PageHeader, SignatureBand, Switch, Tabs, useToast } from "@/components/ui";
import { daysUntil } from "@/lib/clock";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import type { EventStatus } from "@/types/domain";
import type { EventSummary } from "@/api/competition/events";
import { useDeleteEvent, useEvents, useSetHidden } from "../hooks";
import { registrationWindow } from "../model";
import { useWorkspace } from "../store";
import { EndEventModal } from "./EndEventModal";
import { EventPoster } from "./EventPoster";
import { EventStatusBadge } from "./EventStatusBadge";
import { ExportBracketsModal } from "./ExportBracketsModal";

type Dialog = { kind: "end" | "export" | "delete"; event: EventSummary };

/** Countdown to the next upcoming event. */
function NextEventCountdown({ events }: { events: EventSummary[] }) {
  const next = events.filter((e) => e.status === "UPCOMING").sort((a, b) => (a.startTime < b.startTime ? -1 : 1))[0];
  if (!next) return null;
  return (
    <SignatureBand
      kind="countdown"
      visual={
        <div className="cdown">
          <b>{daysUntil(next.startTime)}</b>
          <span>ngày</span>
        </div>
      }
      stats={[
        ["Giải kế tiếp", next.name],
        ["Bắt đầu", formatDate(next.startTime)],
      ]}
      caption="Đếm ngược tới giải sắp diễn ra"
    />
  );
}

/** BTC-02 · Giải đấu */
export function EventsView() {
  const router = useRouter();
  const toast = useToast();
  const { data: events = [] } = useEvents();
  const { eventId, setEventId } = useWorkspace();
  const setHidden = useSetHidden();
  const del = useDeleteEvent();
  const [status, setStatus] = useState<EventStatus | "all">("all");
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const rows = events.filter((e) => status === "all" || e.status === status);
  const count = (s: EventStatus) => events.filter((e) => e.status === s).length;

  return (
    <>
      <PageHeader
        tag="GIẢI ĐẤU"
        eyebrow="Quản trị"
        title="Giải đấu"
        subtitle={`"Ẩn khỏi trang công khai" chỉ làm giải không hiện ở trang lịch thi đấu và kết quả công khai; "Xóa" gỡ giải khỏi toàn hệ thống. Kết thúc giải giữ kết quả và bản chụp, đóng nghiệp vụ.`}
        actions={
          <Button variant="primary" size="lg" icon="plus" onClick={() => router.push("/btc/events/new")}>
            {" Tạo giải đấu"}
          </Button>
        }
      />
      <NextEventCountdown events={events} />
      <Tabs<EventStatus | "all">
        value={status}
        onChange={setStatus}
        items={[
          { value: "all", label: "Tất cả", count: events.length },
          { value: "LIVE", label: "Đang đấu", count: count("LIVE") },
          { value: "UPCOMING", label: "Sắp tới", count: count("UPCOMING") },
          { value: "ENDED", label: "Đã kết thúc", count: count("ENDED") },
        ]}
      />
      {rows.length === 0 && (
        <Card>
          <EmptyState title="Không có giải">Chưa có giải nào ở trạng thái này.</EmptyState>
        </Card>
      )}
      <div className="stack" style={{ gap: 14 }}>
        {rows.map((e) => {
          const cur = e.id === eventId;
          const rw = registrationWindow(e);
          return (
            <div key={e.id} className={cn("ev-card", cur && "cur")} style={{ opacity: e.hiddenFromPublic ? 0.72 : 1 }}>
              <EventPoster word={e.posterWord} startTime={e.startTime} posterUrl={e.posterUrl} corner={e.id} />
              <div className="bd">
                <div className="row" style={{ gap: 8 }}>
                  <EventStatusBadge status={e.status} />
                  <Badge tone={rw.tone}>ĐK: {rw.label}</Badge>
                  {cur && <Badge tone="red-outline">Đang quản lý</Badge>}
                  {e.hiddenFromPublic && (
                    <Badge tone="outline">
                      <Icon name="eyeOff" />
                      Ẩn khỏi trang công khai
                    </Badge>
                  )}
                </div>
                <div className="ev-name">{e.name}</div>
                <div className="facts">
                  <span>
                    <Icon name="calendar" />
                  </span>
                  <span>
                    <b>Bắt đầu</b> {formatDateTime(e.startTime)}
                  </span>
                  <span>
                    <b>{e.locationName}</b> · {e.locationAddress}
                  </span>
                </div>
                <div className="facts">
                  <span>{rw.text}</span>
                </div>
                <div className="facts">
                  <span>
                    <b>{e.categoryCount}</b> nội dung
                  </span>
                  <span>
                    <b>{e.bracketCount}</b> nội dung có sơ đồ
                  </span>
                </div>
              </div>
              <div className="ac">
                <Switch on={!e.hiddenFromPublic} label={e.hiddenFromPublic ? "Đang ẩn khỏi trang công khai" : "Hiện trên trang công khai"} onToggle={() => setHidden.mutate({ id: e.id, name: e.name, hidden: !e.hiddenFromPublic })} />
                <div className="acts">
                  {!cur && (
                    <Button
                      size="sm"
                      onClick={() => {
                        setEventId(e.id);
                        toast(`Đang quản lý: ${e.name}`);
                      }}
                    >
                      Chuyển sang giải này
                    </Button>
                  )}
                  <IconButton icon="edit" label="Sửa giải" onClick={() => router.push(`/btc/events/${e.id}`)} />
                  <IconButton icon="sheet" label="Xuất Excel bảng đấu" onClick={() => setDialog({ kind: "export", event: e })} />
                  {e.status !== "ENDED" && <IconButton icon="flagSm" label="Kết thúc giải" tone="red" onClick={() => setDialog({ kind: "end", event: e })} />}
                  <IconButton icon="trash" label="Xóa giải" tone="red" onClick={() => setDialog({ kind: "delete", event: e })} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {dialog?.kind === "end" && <EndEventModal event={dialog.event} otherLive={events.some((x) => x.id !== dialog.event.id && x.status === "LIVE")} onClose={() => setDialog(null)} />}
      {dialog?.kind === "export" && <ExportBracketsModal event={dialog.event} onClose={() => setDialog(null)} />}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Xóa giải đấu"
          eyebrow="Thao tác không hoàn tác"
          body={[
            `Xóa "${dialog.event.name}" khỏi toàn hệ thống. Đây không phải "Ẩn khỏi trang công khai": giải sẽ không còn trong danh sách của BTC.`,
            "Nếu chỉ muốn giải không hiện ở trang công khai, dùng công tắc Ẩn khỏi trang công khai.",
          ]}
          confirmLabel="Xóa giải"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate({ id: dialog.event.id, name: dialog.event.name }, { onSuccess: () => setDialog(null) })}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
