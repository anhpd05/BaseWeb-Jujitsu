"use client";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, FilterBar, FilterItem, LinkButton, LoadingState, PageHeader, SearchInput, Select, Tabs } from "@/components/ui";
import { useToast } from "@/store/toast";
import { EventBoundary, useCurrentEvent } from "@/features/competition/events";
import { useUnsavedGuard } from "@/store/unsaved";
import { useMatches, type MatchDTO } from "@/features/competition/matches";
import { formatDate, formatDateTime } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { BoardSlot } from "@/api/competition/schedule";
import { POOL, useSchedule, useScheduleBoard } from "../hooks";
import { dayWarnings, draftBoutNumbers, parseDndId, type DragData } from "../model";
import { MatChip, MatColumn, matColor, matCount } from "./MatColumn";
import { PoolPanel } from "./PoolPanel";
import { AddSlotModal, AssignRoundsModal, AutoAssignModal, DeleteSlotModal, EditDayModal, EditSlotModal, ProtectedSlotModal, PublishModal } from "./ScheduleModals";
import { MatchPair, RoundPill } from "./SortableMatchRow";

type Dialog =
  | { kind: "add" | "auto" | "day" | "publish" | "discard" }
  | { kind: "edit" | "delete" | "protected" | "rounds"; slot: BoardSlot };

const NO_FILTER = { q: "", cat: "all", unit: "all" };

// Ưu tiên dòng trận dưới con trỏ (chen vào trước dòng đó), rồi tới sàn / chip / cột chờ; bàn phím không có con trỏ nên dùng góc gần nhất.
const collision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  const rows = hits.filter((c) => String(c.id).startsWith("m:"));
  if (rows.length) return rows;
  return hits.length ? hits : closestCorners(args);
};

const announcements: Announcements = {
  onDragStart: () => "Đã nhấc trận lên.",
  onDragOver: ({ over }) => (over ? "Đang ở trên một vị trí thả." : "Đang ở ngoài vùng thả."),
  onDragEnd: ({ over }) => (over ? "Đã thả." : "Đã thả ngoài vùng, không đổi gì."),
  onDragCancel: () => "Đã hủy kéo.",
};
const screenReaderInstructions = { draggable: "Nhấn Space để nhấc trận, dùng phím mũi tên để di chuyển, Space để thả, Esc để hủy." };

/** OPS-05 · Lịch thi đấu: bảng xếp sàn (bản nháp) → lưu → chốt lịch. Trận chuyển sàn bằng kéo thả hoặc theo vòng của nội dung. */
export function ScheduleView() {
  const toast = useToast();
  const ev = useCurrentEvent();
  const { eventId } = ev;
  const matchesQ = useMatches(eventId);
  const scheduleQ = useSchedule(eventId);
  const matches = matchesQ.data ?? [];
  const server = scheduleQ.data;
  const board = useScheduleBoard(eventId, matches);
  const [selectedDay, setDay] = useState(1);
  const [f, setF] = useState(NO_FILTER);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [pubResult, setPubResult] = useState<{ title: string; text: string } | null>(null);
  const [showWarn, setShowWarn] = useState(false);
  const [drag, setDrag] = useState<DragData | null>(null);
  // Chuột: nhích 5px mới kéo (bấm thường vẫn là bấm); cảm ứng: giữ 200ms mới kéo để vuốt vẫn cuộn được.
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  useUnsavedGuard(board.dirty > 0, `Lịch còn ${board.dirty} thay đổi chưa lưu nháp. Rời trang sẽ mất các thay đổi này?`);
  const b = board.board;
  // Chưa có giải / đang tải / lỗi: giữ tiêu đề trang, nội dung là trạng thái tương ứng.
  if (!ev.event || ev.isError || scheduleQ.isError || !b || !server) {
    return (
      <>
        <PageHeader eyebrow="Vận hành thi đấu" title="Lịch thi đấu" subtitle="Xếp trận vào sàn, lưu nháp rồi chốt lịch cho khán giả." />
        <EventBoundary ev={ev}>
          {scheduleQ.isError ? (
            <ErrorState what="lịch thi đấu" onRetry={() => scheduleQ.refetch()} />
          ) : (
            <Card>
              <LoadingState label="Đang tải lịch thi đấu…" />
            </Card>
          )}
        </EventBoundary>
      </>
    );
  }

  const close = () => setDialog(null);
  const byId = new Map(matches.map((m) => [m.id, m]));
  const activeDay = b.days.find((d) => d.day === selectedDay) ?? b.days[0];
  const day = activeDay?.day ?? 1;
  const dd = activeDay?.date ?? "";
  const daySlots = b.slots.filter((s) => s.day === day);
  const placed = new Set(b.slots.flatMap((s) => s.queue));
  const numbers = draftBoutNumbers(b.slots, byId, board.started);
  const bracketCats = [...new Map(matches.filter((m) => m.categoryBracket !== "none").map((m) => [m.categoryId, m])).values()].sort((x, y) => x.categoryOrder - y.categoryOrder);
  const q = f.q.trim().toLowerCase();
  const visible = (m: MatchDTO) =>
    (!q || [m.red, m.blue].some((s) => s.known && s.name.toLowerCase().includes(q))) &&
    (f.cat === "all" || m.categoryId === f.cat) &&
    (f.unit === "all" || [m.red.unitId, m.blue.unitId].some((u) => String(u) === f.unit));
  const pool = matches.filter((m) => m.categoryBracket !== "none" && !m.bye && !placed.has(m.id));
  // Đơn vị lấy từ chính các trận (không gọi thêm danh sách CLB, vốn cần quyền riêng).
  const units = [...new Map(matches.flatMap((m) => [m.red, m.blue]).filter((s) => s.unitId !== null).map((s) => [s.unitId!, { id: s.unitId!, name: s.unit }])).values()].sort((x, y) => x.name.localeCompare(y.name, "vi"));
  const names = new Map<number, string>();
  matches.forEach((m) => {
    if (m.redAthleteId) names.set(m.redAthleteId, m.red.name);
    if (m.blueAthleteId) names.set(m.blueAthleteId, m.blue.name);
  });
  const missing = daySlots.reduce((n, s) => n + s.queue.length - matCount(s, byId), 0);
  const warns = [
    ...board.warnings.map((text) => ({ text, severe: false })),
    ...(matchesQ.data ? dayWarnings(day, daySlots, byId, (id) => names.get(id) ?? "") : []),
    ...(missing && matchesQ.data ? [{ text: `${missing} trận trong lịch không còn dữ liệu — không được tính vào số trận và không hiện trên bảng.`, severe: false }] : []),
  ];
  const severe = warns.some((w) => w.severe);
  const noMatch = `Không có trận khớp${q ? ` “${f.q.trim()}”` : " bộ lọc"}.`;
  const clearFilter = () => setF(NO_FILTER);
  const noChanges = board.dirty === 0;

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setDrag(null);
    const data = active.data.current as DragData | undefined;
    if (!over || !data) return;
    const o = parseDndId(over.id);
    let to: string | null = null;
    let index: number | undefined;
    if (o.kind === "m") {
      const s = b.slots.find((x) => x.queue.includes(o.value));
      if (s) {
        to = s.slotId;
        index = s.queue.indexOf(o.value);
      }
    } else if (o.kind === "slot" || o.kind === "chip") to = o.value;
    else if (o.kind === "pool") to = POOL;
    if (!to) return;
    if (data.type === "match") board.ops.moveTo(data.matchId, to, index);
    else if (to !== POOL) {
      const n = board.ops.placeMany(data.matchIds, to, index);
      if (n) toast(`Đã xếp ${n} trận ${data.label} vào ${b.slots.find((s) => s.slotId === to)?.name}.`);
    }
  };
  const dragged = drag?.type === "match" ? byId.get(drag.matchId) : undefined;

  return (
    <>
      <PageHeader
        eyebrow={`Vận hành thi đấu · ${ev.event.name}`}
        title="Lịch thi đấu"
        subtitle={
          <span className="sc-sub">
            {board.savedAt ? <span>Đã lưu nháp lúc {board.savedAt}</span> : board.dirty === 0 && <span>Chưa có thay đổi</span>}
            {board.dirty > 0 && <Badge tone="pending">{board.dirty} thay đổi chưa lưu</Badge>}
            <Badge tone={server.publishedAt ? "teal" : "outline"}>{server.publishedAt ? `Đã chốt lịch lúc ${formatDateTime(server.publishedAt)}` : "Chưa chốt lịch"}</Badge>
          </span>
        }
        actions={
          <>
            <Button variant="ghost" icon="monitor" href={`/lich-thi-dau?eventId=${eventId}`} target="_blank">
              Mở màn khán giả
            </Button>
            {activeDay && <Button variant="ghost" icon="calendar" onClick={() => setDialog({ kind: "day" })}>
              Sửa ngày
            </Button>}
            {b.slots.length > 0 && (
              <Access perm={PERMS.SCHEDULES_PUBLISH} hide>
                <Button variant="primary" size="lg" icon="check" onClick={() => setDialog({ kind: "publish" })}>
                  Chốt lịch
                </Button>
              </Access>
            )}
          </>
        }
      />
      <DndContext
        sensors={sensors}
        collisionDetection={collision}
        accessibility={{ announcements, screenReaderInstructions }}
        onDragStart={({ active }) => setDrag((active.data.current as DragData | undefined) ?? null)}
        onDragCancel={() => setDrag(null)}
        onDragEnd={onDragEnd}
      >
        {matchesQ.isError && (
          <Alert tone="err" action={<LinkButton onClick={() => matchesQ.refetch()}>Thử lại</LinkButton>}>
            Không tải được danh sách trận, bảng đang hiện không có trận.
          </Alert>
        )}
        <div className="sb-bar">
          {activeDay && <div className="sb-days">
            <Tabs
              label="Ngày thi đấu"
              items={b.days.map((d) => ({ value: String(d.day), label: `Ngày ${d.day} · ${formatDate(d.date).slice(0, 5)}`, count: b.slots.filter((s) => s.day === d.day).reduce((n, s) => n + matCount(s, byId), 0) }))}
              value={String(day)}
              onChange={(v) => setDay(+v)}
            />
          </div>}
          <div className="sb-filters">
            <FilterBar>
              <FilterItem width="lg">
                <SearchInput value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Tìm VĐV" aria-label="Tìm VĐV trên bảng" />
              </FilterItem>
              <FilterItem>
                <Select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })} aria-label="Lọc theo nội dung" options={[{ value: "all", label: "Mọi nội dung" }, ...bracketCats.map((m) => ({ value: m.categoryId, label: m.categoryName }))]} />
              </FilterItem>
              <FilterItem>
                <Select value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} aria-label="Lọc theo đơn vị" options={[{ value: "all", label: "Mọi đơn vị" }, ...units.map((u) => ({ value: String(u.id), label: u.name }))]} />
              </FilterItem>
            </FilterBar>
          </div>
          {daySlots.length > 0 && (
            <div className="sb-chips" role="group" aria-label="Sàn trong ngày (bấm để cuộn tới, thả trận vào để xếp cuối sàn)">
              {daySlots.map((s, i) => (
                <MatChip key={s.slotId} s={s} color={matColor(i)} count={matCount(s, byId)} started={board.started.has(s.slotId)} />
              ))}
            </div>
          )}
          <div className="sb-acts">
            {warns.length > 0 && (
              <Button size="sm" variant={severe ? "danger" : "ghost"} icon="alert" aria-expanded={showWarn} onClick={() => setShowWarn(!showWarn)}>
                {warns.length} cảnh báo
              </Button>
            )}
            {activeDay && (
              <Button size="sm" variant="ghost" icon="wand" onClick={() => setDialog({ kind: "auto" })}>
                Tự động xếp
              </Button>
            )}
            <Button size="sm" variant="ghost" icon="plus" onClick={() => setDialog({ kind: "add" })}>
              Tạo sàn
            </Button>
            <Button size="sm" variant="ghost" disabled={noChanges} onClick={() => setDialog({ kind: "discard" })}>
              Bỏ thay đổi
            </Button>
            <Access perm={PERMS.SCHEDULES_UPDATE} hide>
              <Button size="sm" variant="dark" disabled={noChanges} loading={board.saving} onClick={board.save} title="Thứ tự trận là bản nháp tới khi chốt lịch; ngày, giờ và thông số sàn áp dụng ngay khi lưu.">
                Lưu nháp
              </Button>
            </Access>
          </div>
        </div>
        {showWarn && warns.length > 0 && (
          <Alert tone={severe ? "err" : "warn"} action={<LinkButton onClick={() => setShowWarn(false)}>Đóng</LinkButton>}>
            <ul>
              {warns.map((w) => (
                <li key={w.text}>{w.text}</li>
              ))}
            </ul>
          </Alert>
        )}
        {pubResult && (
          <Alert tone="ok" icon="info" action={<LinkButton onClick={() => setPubResult(null)}>Đóng</LinkButton>}>
            <b>{pubResult.title}</b>
            <div>{pubResult.text}</div>
          </Alert>
        )}
        <div className="sb-board">
          <PoolPanel pool={pool} visible={visible} mats={daySlots} started={board.started} board={board} noMatch={noMatch} onClear={clearFilter} />
          <div className="sb-strip">
            {daySlots.length === 0 && (
              <Card className="sb-none">
                <EmptyState title={activeDay ? "Ngày này chưa có sàn" : "Chưa có ngày thi đấu"}>
                  Tạo sàn và chọn ngày thi đấu để bắt đầu xếp trận.
                  <Button icon="plus" onClick={() => setDialog({ kind: "add" })}>
                    Tạo sàn
                  </Button>
                </EmptyState>
              </Card>
            )}
            {daySlots.map((s, i) => (
              <MatColumn
                key={s.slotId}
                s={s}
                color={matColor(i)}
                date={dd}
                byId={byId}
                numbers={numbers}
                visible={visible}
                started={board.started.has(s.slotId)}
                noMatch={noMatch}
                onClear={clearFilter}
                board={board}
                onDialog={(kind) => setDialog({ kind, slot: s })}
              />
            ))}
          </div>
        </div>
        <DragOverlay dropAnimation={null}>
          {dragged ? (
            <div className="sb-ghost">
              <RoundPill m={dragged} />
              <span className="sb-cat">{dragged.categoryName}</span>
              <MatchPair m={dragged} />
            </div>
          ) : drag?.type === "group" ? (
            <div className="sb-ghost">
              <b>{drag.label}</b>
              <span className="sb-n">{drag.matchIds.length} trận</span>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {dialog?.kind === "add" && (
        <AddSlotModal
          board={board}
          initialDate={dd}
          onAdded={(d, name) => {
            setDay(d);
            toast(`Đã thêm ${name} vào ngày ${d}.`);
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "discard" && (
        <ConfirmDialog
          title="Bỏ thay đổi"
          eyebrow="Lịch thi đấu"
          danger
          confirmLabel="Bỏ thay đổi"
          body={[`Bỏ ${board.dirty} thay đổi chưa lưu và quay về bảng xếp sàn đã lưu gần nhất. Không hoàn tác được.`]}
          onConfirm={() => {
            board.cancel();
            close();
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "edit" && <EditSlotModal board={board} slot={dialog.slot} started={board.started.has(dialog.slot.slotId)} onClose={close} />}
      {dialog?.kind === "delete" && <DeleteSlotModal board={board} slot={dialog.slot} onDone={(m) => toast(m)} onClose={close} />}
      {dialog?.kind === "protected" && <ProtectedSlotModal slot={dialog.slot} byId={byId} onClose={close} />}
      {dialog?.kind === "rounds" && <AssignRoundsModal board={board} slot={dialog.slot} matches={matches} onDone={(m) => toast(m)} onClose={close} />}
      {dialog?.kind === "day" && <EditDayModal board={board} day={{ day, date: dd }} onDone={(m) => toast(m)} onClose={close} />}
      {dialog?.kind === "auto" && <AutoAssignModal board={board} day={day} days={b.days} matches={matches} onClose={close} />}
      {dialog?.kind === "publish" && (
        <PublishModal
          board={board}
          day={day}
          daysCount={b.days.length}
          matches={matches}
          onClose={close}
          onPublished={(r, scope) =>
            setPubResult({ title: `Đã chốt lịch ${scope === "all" ? "toàn giải" : `ngày ${day}`}`, text: `Đã chốt ${r.written} trận, đánh lại số ${r.renumbered} trận. Khán giả thấy lịch mới.` })
          }
        />
      )}
    </>
  );
}
