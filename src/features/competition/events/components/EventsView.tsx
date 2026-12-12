"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { DaiHoiRibbons } from "@/components/patterns";
import { queryGate } from "@/components/layout/PageStates";
import { Badge, Button, clickableRow, ConfirmDialog, EmptyState, Icon, IconButton, SearchInput, Switch, Table } from "@/components/ui";
import { useToast } from "@/store/toast";
import { daysUntil } from "@/lib/clock";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { EventStatus } from "@/types/domain";
import type { EventSummary } from "@/api/competition/events";
import { useCurrentEvent, useDeleteEvent, useEvents, useSetHidden } from "../hooks";
import { registrationWindow } from "../model";
import { useWorkspace } from "../store";
import { EndEventModal } from "./EndEventModal";
import { EventPoster } from "./EventPoster";
import { EventStatusBadge } from "./EventStatusBadge";
import { ExportBracketsModal } from "./ExportBracketsModal";

type Dialog = { kind: "end" | "export" | "delete"; event: EventSummary };
type Filter = EventStatus | "all";

const STATUS_LABEL: Record<EventStatus, string> = { LIVE: "Đang đấu", UPCOMING: "Sắp tới", ENDED: "Đã kết thúc" };

/** BTC-02 · Giải đấu, theme Đại hội X: hero giải đang quản lý, KPI kiêm bộ lọc trạng thái, bảng giải + thông tin giải đang xem. */
export function EventsView() {
  const router = useRouter();
  const toast = useToast();
  const eventsQ = useEvents();
  const { data: events = [] } = eventsQ;
  const { event: cur, eventId } = useCurrentEvent();
  const setEventId = useWorkspace((s) => s.setEventId);
  const setHidden = useSetHidden();
  const del = useDeleteEvent();
  const [status, setStatus] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const key = q.trim().toLowerCase();
  const rows = events.filter((e) => (status === "all" || e.status === status) && (!key || e.name.toLowerCase().includes(key)));
  const count = (s: EventStatus) => events.filter((e) => e.status === s).length;
  const sel = events.find((e) => e.id === (selectedId ?? eventId)) ?? rows[0];
  const next = events.filter((e) => e.status === "UPCOMING").sort((a, b) => (a.startTime < b.startTime ? -1 : 1))[0];

  const filters: [Filter, string, number, string?][] = [
    ["all", "Tất cả giải", events.length],
    ["LIVE", "Đang đấu", count("LIVE")],
    ["UPCOMING", "Sắp tới", count("UPCOMING"), next ? `Giải kế tiếp còn ${daysUntil(next.startTime)} ngày` : undefined],
    ["ENDED", "Đã kết thúc", count("ENDED")],
  ];

  const gate = queryGate(eventsQ);
  if (gate) return gate;

  return (
    <Access perm={PERMS.EVENTS_LIST}>
      <div className="dash ev">
        <section className="dash-hero" aria-labelledby="ev-title">
          <DaiHoiRibbons className="dash-ribbons" />
          <div className="ev-top">
            <h1 className="ev-h1" id="ev-title">
              Giải đấu
            </h1>
            <Access perm={PERMS.EVENTS_CREATE} hide>
              <Button variant="primary" icon="plus" onClick={() => router.push("/btc/events/new")}>
                Tạo giải
              </Button>
            </Access>
          </div>
          {cur ? <CurrentHero e={cur} onEdit={() => router.push(`/btc/events/${cur.id}`)} onExport={() => setDialog({ kind: "export", event: cur })} /> : (
            <div className="dash-hero-in">
              <span className="dash-eyebrow">Chưa chọn giải</span>
              <p className="dash-title">Chưa có giải đang quản lý</p>
              <p className="dash-meta">Chọn một giải trong danh sách bên dưới hoặc tạo giải mới.</p>
            </div>
          )}
        </section>

        <div className="dash-kpis">
          {filters.map(([v, label, n, sub]) => (
            <button key={v} type="button" aria-pressed={status === v} onClick={() => setStatus(v)}>
              <b className={v === "LIVE" ? "c-red" : undefined}>{n}</b>
              <span>{label}</span>
              {sub && <small className="ev-kpi-sub">{sub}</small>}
            </button>
          ))}
        </div>

        <div className="mdv side-r ev-body">
          <section className="panel">
            <div className="panel-h">
              <h2 className="h2">Danh sách giải</h2>
              <div style={{ width: 220 }}>
                <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tên giải" aria-label="Tìm tên giải" />
              </div>
            </div>
            {rows.length === 0 ? (
              <EmptyState title="Không có giải">Chưa có giải nào khớp.</EmptyState>
            ) : (
              <Table minWidth={480}>
                <thead>
                  <tr>
                    <th>Giải</th>
                    <th>Ngày</th>
                    <th>Địa điểm</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((e) => (
                    <tr key={e.id} className={cn("hov clk", sel?.id === e.id && "hl")} {...clickableRow(() => setSelectedId(e.id))}>
                      <td className="ev-cell">
                        <div className="ell">{e.name}</div>
                        <div className="ev-sub">
                          {e.id === eventId && <Badge tone="red-outline">Đang quản lý</Badge>}
                          {e.hiddenFromPublic && <Badge tone="outline">Ẩn</Badge>}
                          <small>
                            {e.categoryCount} nội dung · {e.bracketCount} sơ đồ
                          </small>
                        </div>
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
                <h2 className="h2">{sel.id === eventId ? "Giải đang quản lý" : "Giải đang xem"}</h2>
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

/** Hero content for the event the topbar is managing: name, date, venue, registration window, quick actions, poster. */
function CurrentHero({ e, onEdit, onExport }: { e: EventSummary; onEdit: () => void; onExport: () => void }) {
  const rw = registrationWindow(e);
  return (
    <>
      <div className="dash-hero-in">
        <span className="dash-eyebrow">
          {e.status === "LIVE" && <i />}
          Giải đang quản lý · {STATUS_LABEL[e.status]}
        </span>
        <p className="dash-title">{e.name}</p>
        <p className="dash-meta">
          <b>{formatDate(e.startTime)}</b>
          <i />
          {e.locationName}
          <i />
          ĐK: {rw.label}
          {rw.daysLeft != null && ` · còn ${rw.daysLeft} ngày`}
          <i />
          {e.categoryCount} nội dung · {e.bracketCount} sơ đồ
        </p>
        <div className="dash-row">
          <Access perm={PERMS.EVENTS_UPDATE} hide>
            <Button variant="primary" icon="edit" onClick={onEdit}>
              Sửa giải
            </Button>
          </Access>
          <button type="button" className="dash-ghost" onClick={onExport}>
            <Icon name="sheet" />
            Xuất Excel
          </button>
          {!e.hiddenFromPublic && (
            <Link href={`/lich-thi-dau?eventId=${e.id}`} className="dash-ghost">
              <Icon name="globe" />
              Trang công khai
            </Link>
          )}
        </div>
      </div>
      <div className="ev-poster">
        <EventPoster word={e.posterWord} startTime={e.startTime} posterUrl={e.posterUrl} />
      </div>
    </>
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
      <div className="ev-head">
        <EventPoster word={e.posterWord} startTime={e.startTime} posterUrl={e.posterUrl} />
        <div>
          <b>{e.name}</b>
          <small>{e.locationAddress}</small>
        </div>
      </div>
      <dl className="ev-facts">
        <div>
          <dt>Bắt đầu</dt>
          <dd>{formatDateTime(e.startTime)}</dd>
        </div>
        <div>
          <dt>Trạng thái</dt>
          <dd>{STATUS_LABEL[e.status]}</dd>
        </div>
        <div>
          <dt>Mở đăng ký</dt>
          <dd>{e.registrationOpenAt ? formatDateTime(e.registrationOpenAt) : "Không giới hạn"}</dd>
        </div>
        <div>
          <dt>Hạn đăng ký</dt>
          <dd className={cn(rw.closingSoon && "is-hot")}>
            {e.registrationCloseAt ? formatDateTime(e.registrationCloseAt) : "Không giới hạn"}
            {rw.closingSoon && " · sắp đóng"}
          </dd>
        </div>
        <div className="is-full">
          <dt>Địa điểm</dt>
          <dd>{e.locationName}</dd>
        </div>
        <div className="is-full">
          <dt>Quy mô</dt>
          <dd>
            {e.categoryCount} nội dung · {e.bracketCount} có sơ đồ
            {e.schedulePublishedAt ? ` · lịch chốt ${formatDateTime(e.schedulePublishedAt)}` : ""}
          </dd>
        </div>
      </dl>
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
