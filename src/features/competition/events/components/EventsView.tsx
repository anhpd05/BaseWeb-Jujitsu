"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Badge, Button, Card, CardBody, CardFooter, CardHeader, ConfirmDialog, EmptyState, ErrorState, FilterBar, FilterItem, IconButton, LoadingState, PageHeader, Pager, SearchInput, Switch, Table, Tabs, Tr, usePagination } from "@/components/ui";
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

interface IEventDialog {
  kind: "end" | "export" | "delete";
  event: EventSummary;
}
type Filter = EventStatus | "all";

const STATUS_LABEL: Record<EventStatus, string> = { LIVE: "Đang đấu", UPCOMING: "Sắp tới", ENDED: "Đã kết thúc" };

const FILTER_TABS: { value: Filter; label: string }[] = [
  { value: "all", label: "Tất cả giải" },
  { value: "LIVE", label: "Đang đấu" },
  { value: "UPCOMING", label: "Sắp tới" },
  { value: "ENDED", label: "Đã kết thúc" },
];

/** BTC-02 · Giải đấu: dải số liệu, tab trạng thái, tìm tên giải, bảng giải + thẻ thông tin giải đang xem. */
export function EventsView() {
  const router = useRouter();
  const toast = useToast();
  const eventsQ = useEvents();
  const events = eventsQ.data;
  const { eventId } = useCurrentEvent();
  const setEventId = useWorkspace((s) => s.setEventId);
  const setHidden = useSetHidden();
  const del = useDeleteEvent();
  const [status, setStatus] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<IEventDialog | null>(null);

  const key = q.trim().toLowerCase();
  const filtered = !!key || status !== "all";
  const rows = events?.filter((e) => (status === "all" || e.status === status) && (!key || e.name.toLowerCase().includes(key))) ?? [];
  const page = usePagination(rows, 12, `${status}:${key}`);
  const clearFilters = () => {
    setQ("");
    setStatus("all");
  };
  const next = events?.filter((e) => e.status === "UPCOMING").sort((a, b) => (a.startTime < b.startTime ? -1 : 1))[0];
  const header = (
    <PageHeader
      eyebrow="Tổ chức giải"
      title="Giải đấu"
      subtitle={next ? `Giải kế tiếp còn ${daysUntil(next.startTime)} ngày.` : "Danh sách giải, thời gian đăng ký và hiển thị ở trang công khai."}
      actions={
        <Access perm={PERMS.EVENTS_CREATE} hide>
          <Button variant="primary" icon="plus" href="/btc/events/new">
            Tạo giải
          </Button>
        </Access>
      }
    />
  );

  if (!events || eventsQ.isError) {
    return (
      <Access perm={PERMS.EVENTS_LIST}>
        {header}
        {eventsQ.isError ? (
          <ErrorState what="danh sách giải" onRetry={() => eventsQ.refetch()} />
        ) : (
          <Card>
            <LoadingState label="Đang tải danh sách giải…" />
          </Card>
        )}
      </Access>
    );
  }

  const count = (s: EventStatus) => events.filter((e) => e.status === s).length;
  const sel = events.find((e) => e.id === (selectedId ?? eventId)) ?? rows[0];

  return (
    <Access perm={PERMS.EVENTS_LIST}>
      {header}
      <Tabs
        items={FILTER_TABS.map((t) => ({ ...t, count: t.value === "all" ? events.length : count(t.value) }))}
        value={status}
        onChange={setStatus}
      />
      <FilterBar>
        <FilterItem label="Tìm giải" width="lg">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên giải" aria-label="Tìm tên giải" />
        </FilterItem>
      </FilterBar>

      <div className="mdv side-r">
        <Card>
          <CardHeader title="Danh sách giải" count={rows.length} />
          {rows.length === 0 ? (
            filtered ? (
              <EmptyState title={key ? `Không có giải khớp “${q.trim()}”` : "Không có giải ở trạng thái này"}>
                <Button onClick={clearFilters}>Xóa bộ lọc</Button>
              </EmptyState>
            ) : (
              <EmptyState title="Chưa có giải đấu">
                Tạo giải đầu tiên để bắt đầu quản lý nội dung, sơ đồ và lịch thi đấu.
                <Access perm={PERMS.EVENTS_CREATE} hide>
                  <Button icon="plus" href="/btc/events/new">
                    Tạo giải
                  </Button>
                </Access>
              </EmptyState>
            )
          ) : (
            <Table minWidth={536}>
              <thead>
                <tr>
                  <th className="stt" scope="col">STT</th>
                  <th>Giải</th>
                  <th>Ngày</th>
                  <th>Địa điểm</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((e, i) => (
                  <Tr key={e.id} className={cn(sel?.id === e.id && "hl")} onActivate={() => setSelectedId(e.id)}>
                    <td className="stt">{page.page * page.size + i + 1}</td>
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
                    <td className="ev-loc">
                      <div className="ell">{e.locationName}</div>
                    </td>
                    <td>
                      <EventStatusBadge status={e.status} />
                    </td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
          {page.pages > 1 && <CardFooter className="ev-footer"><Pager p={page} /></CardFooter>}
        </Card>

        {sel && (
          <Card>
            <CardHeader title={sel.id === eventId ? "Giải đang quản lý" : "Giải đang xem"} actions={<EventStatusBadge status={sel.status} />} />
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
          </Card>
        )}
      </div>
      {dialog?.kind === "end" && <EndEventModal event={dialog.event} otherLive={events.some((x) => x.id !== dialog.event.id && x.status === "LIVE")} onClose={() => setDialog(null)} />}
      {dialog?.kind === "export" && <ExportBracketsModal event={dialog.event} onClose={() => setDialog(null)} />}
      {dialog?.kind === "delete" && (
        <ConfirmDialog
          title="Xóa giải đấu"
          eyebrow={dialog.event.name}
          body={[
            `Xóa "${dialog.event.name}" khỏi toàn hệ thống. Đây không phải "Ẩn khỏi trang công khai": giải sẽ không còn trong danh sách của BTC. Không hoàn tác được.`,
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

// Thông tin chi tiết và thao tác của một giải: đăng ký, ẩn/hiện công khai, xuất Excel, kết thúc, xóa, chuyển giải làm việc.
function EventSettings({ e, current, onSwitch, onEdit, onToggleHidden, onDialog }: {
  e: EventSummary;
  current: boolean;
  onSwitch: () => void;
  onEdit: () => void;
  onToggleHidden: () => void;
  onDialog: (kind: IEventDialog["kind"]) => void;
}) {
  const rw = registrationWindow(e);
  return (
    <CardBody className="stack">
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
        <Badge tone={rw.tone}>Đăng ký: {rw.label}</Badge>
      </div>
      <div className="row sb">
        <div className="row">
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
        <div className="row">
          {!e.hiddenFromPublic && (
            <Button variant="ghost" icon="globe" href={`/lich-thi-dau?eventId=${e.id}`}>
              Trang công khai
            </Button>
          )}
          {!current && <Button onClick={onSwitch}>Chuyển sang giải này</Button>}
          <Access perm={PERMS.EVENTS_UPDATE} hide>
            <Button icon="edit" onClick={onEdit}>
              Sửa giải
            </Button>
          </Access>
        </div>
      </div>
    </CardBody>
  );
}
