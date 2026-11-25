"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Badge, Button, ConfirmDialog, EmptyState, IconButton, PageHeader, SearchInput, SignatureBand, Switch, Table, Tabs, type Stat } from "@/components/ui";
import { useToast } from "@/store/toast";
import { daysUntil } from "@/lib/clock";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { EventStatus } from "@/types/domain";
import type { EventSummary } from "@/api/competition/events";
import { useDeleteEvent, useEvents, useSetHidden } from "../hooks";
import { registrationWindow } from "../model";
import { useWorkspace } from "../store";
import { EndEventModal } from "./EndEventModal";
import { EventStatusBadge } from "./EventStatusBadge";
import { ExportBracketsModal } from "./ExportBracketsModal";

type Dialog = { kind: "end" | "export" | "delete"; event: EventSummary };

const STATUS_LABEL: Record<EventStatus, string> = { LIVE: "Đang đấu", UPCOMING: "Sắp tới", ENDED: "Đã kết thúc" };

function ValueBox({ label, value, hot }: { label: string; value: string; hot?: boolean }) {
  return (
    <div className="field">
      <span className="lbl">{label}</span>
      <div className={cn("vbox", hot && "hot")}>{value}</div>
    </div>
  );
}

/** BTC-02 · Giải đấu — VIMMA layout: event table on the left, the selected event's settings on the right. */
export function EventsView() {
  const router = useRouter();
  const toast = useToast();
  const { data: events = [] } = useEvents();
  const { eventId, setEventId } = useWorkspace();
  const setHidden = useSetHidden();
  const del = useDeleteEvent();
  const [status, setStatus] = useState<EventStatus | "all">("all");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const key = q.trim().toLowerCase();
  const rows = events.filter((e) => (status === "all" || e.status === status) && (!key || e.name.toLowerCase().includes(key)));
  const count = (s: EventStatus) => events.filter((e) => e.status === s).length;
  const sel = events.find((e) => e.id === (selectedId ?? eventId)) ?? rows[0];
  const next = events.filter((e) => e.status === "UPCOMING").sort((a, b) => (a.startTime < b.startTime ? -1 : 1))[0];

  const stats: Stat[] = [
    ["Giải trong hệ thống", events.length, "ink"],
    ["Đang đấu", count("LIVE"), "red"],
    ["Sắp tới", count("UPCOMING"), "blue"],
    ["Đã kết thúc", count("ENDED"), "ink"],
  ];
  if (next) stats.push(["Ngày tới giải kế tiếp", daysUntil(next.startTime), "gold"]);

  return (
    <Access perm={PERMS.EVENTS_LIST}>
      <PageHeader
        eyebrow="Quản trị giải"
        title="Giải đấu"
        subtitle="Mỗi giải có lịch, sàn, nội dung và hạn đăng ký riêng. Giải đang chọn hiển thị trên thanh trên cùng."
        actions={
          <Access perm={PERMS.EVENTS_CREATE} hide>
            <Button variant="primary" icon="plus" onClick={() => router.push("/btc/events/new")}>
              Tạo giải
            </Button>
          </Access>
        }
      />
      <SignatureBand kind="stats" stats={stats} />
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
      <div className="mdv side-r">
        <section className="panel">
          <div className="panel-h">
            <b className="h2">Danh sách giải</b>
            <div style={{ width: 220 }}>
              <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên giải" />
            </div>
          </div>
          {rows.length === 0 ? (
            <EmptyState title="Không có giải">Chưa có giải nào khớp.</EmptyState>
          ) : (
            <Table minWidth={480}>
              <thead>
                <tr>
                  <th>Giải</th>
                  <th>Thời gian</th>
                  <th>Địa điểm</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((e) => (
                  <tr key={e.id} className={cn("hov clk", sel?.id === e.id && "hl")} onClick={() => setSelectedId(e.id)} style={{ opacity: e.hiddenFromPublic ? 0.65 : 1 }}>
                    <td style={{ fontWeight: 600, maxWidth: 240 }}>
                      <div className="ell">{e.name}</div>
                      <small style={{ color: e.id === eventId ? "var(--red)" : "var(--muted)", fontSize: 11.5, fontWeight: 400 }}>
                        {e.id === eventId ? "Đang quản lý · " : ""}
                        {e.categoryCount} nội dung · {e.bracketCount} sơ đồ
                      </small>
                    </td>
                    <td className="nw">{formatDate(e.startTime)}</td>
                    <td style={{ maxWidth: 180 }}>
                      <div className="ell">{e.locationName}</div>
                    </td>
                    <td>
                      <EventStatusBadge status={e.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </section>

        {sel && (
          <section className="panel">
            <div className="panel-h">
              <b className="h2">{sel.id === eventId ? "Cấu hình giải đang chọn" : "Cấu hình giải"}</b>
              <EventStatusBadge status={sel.status} />
            </div>
            <EventSettings
              e={sel}
              current={sel.id === eventId}
              onSwitch={() => {
                setEventId(sel.id);
                toast(`Đang quản lý: ${sel.name}`);
              }}
              onEdit={() => router.push(`/btc/events/${sel.id}`)}
              onToggleHidden={() => setHidden.mutate({ id: sel.id, name: sel.name, hidden: !sel.hiddenFromPublic })}
              onDialog={(kind) => setDialog({ kind, event: sel })}
            />
          </section>
        )}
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
    </Access>
  );
}

function EventSettings({ e, current, onSwitch, onEdit, onToggleHidden, onDialog }: {
  e: EventSummary;
  current: boolean;
  onSwitch: () => void;
  onEdit: () => void;
  onToggleHidden: () => void;
  onDialog: (kind: Dialog["kind"]) => void;
}) {
  const rw = registrationWindow(e);
  return (
    <div className="panel-b">
      <ValueBox label="Tên giải" value={e.name} />
      <div className="fgrid">
        <ValueBox label="Bắt đầu" value={formatDateTime(e.startTime)} />
        <ValueBox label="Trạng thái" value={STATUS_LABEL[e.status]} />
        <ValueBox label="Mở đăng ký" value={e.registrationOpenAt ? formatDateTime(e.registrationOpenAt) : "Không giới hạn"} />
        <ValueBox label="Hạn đăng ký" value={e.registrationCloseAt ? formatDateTime(e.registrationCloseAt) : "Không giới hạn"} hot={rw.closingSoon} />
      </div>
      <ValueBox label="Địa điểm" value={`${e.locationName} · ${e.locationAddress}`} />
      <ValueBox label="Quy mô" value={`${e.categoryCount} nội dung · ${e.bracketCount} có sơ đồ${e.schedulePublishedAt ? ` · lịch chốt ${formatDateTime(e.schedulePublishedAt)}` : ""}`} />
      <div className="row sb">
        <Access perm={PERMS.EVENTS_UPDATE} hide>
          <Switch on={!e.hiddenFromPublic} label={e.hiddenFromPublic ? "Đang ẩn khỏi trang công khai" : "Hiện trên trang công khai"} onToggle={onToggleHidden} />
        </Access>
        <Badge tone={rw.tone}>ĐK: {rw.label}</Badge>
      </div>
      <div className="row sb" style={{ paddingTop: 4 }}>
        <div className="row" style={{ gap: 6 }}>
          <IconButton icon="sheet" label="Xuất Excel bảng đấu" onClick={() => onDialog("export")} />
          {e.status !== "ENDED" && (
            <Access perm={PERMS.EVENTS_UPDATE} hide>
              <IconButton icon="flagSm" label="Kết thúc giải" tone="red" onClick={() => onDialog("end")} />
            </Access>
          )}
          <Access perm={PERMS.EVENTS_DELETE} hide>
            <IconButton icon="trash" label="Xóa giải" tone="red" onClick={() => onDialog("delete")} />
          </Access>
        </div>
        <div className="row" style={{ gap: 6 }}>
          {!current && <Button onClick={onSwitch}>Chuyển sang giải này</Button>}
          <Access perm={PERMS.EVENTS_UPDATE} hide>
            <Button variant="primary" icon="edit" onClick={onEdit}>
              Sửa giải
            </Button>
          </Access>
        </div>
      </div>
    </div>
  );
}
