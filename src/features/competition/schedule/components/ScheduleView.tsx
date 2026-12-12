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
import { Alert, Badge, Button, ConfirmDialog, LinkButton, PageHeader, SearchInput, Select } from "@/components/ui";
import { useToast } from "@/store/toast";
import { useUnsavedGuard } from "@/store/unsaved";
import { useCurrentEvent } from "@/features/competition/events";
import { useMatches, type MatchDTO } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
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
  | { kind: "add" | "auto" | "day" | "publish" | "cancel" }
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

/** OPS-05 · Lịch thi đấu: mat board (draft) → save → publish. Matches move by drag and drop or by category round. */
export function ScheduleView() {
  const toast = useToast();
  const { eventId } = useCurrentEvent();
  const { data: matches = [] } = useMatches(eventId);
  const { data: server } = useSchedule(eventId);
  const board = useScheduleBoard(eventId, matches);
  const [day, setDay] = useState(1);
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
  if (!b || !server) return null;

  const close = () => setDialog(null);
  const byId = new Map(matches.map((m) => [m.id, m]));
  const dd = b.days.find((d) => d.day === day)?.date ?? b.days[0]?.date ?? "";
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
    ...dayWarnings(day, daySlots, byId, (id) => names.get(id) ?? ""),
    ...(missing ? [{ text: `${missing} trận trong lịch không còn dữ liệu — không được tính vào số trận và không hiện trên bảng.`, severe: false }] : []),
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
        eyebrow="Sắp xếp & Thi đấu"
        title="Lịch thi đấu"
        subtitle={
          <div className="sc-sub">
            {board.savedAt ? <span>Đã lưu nháp lúc {board.savedAt}</span> : board.dirty === 0 && <span>Chưa có thay đổi</span>}
            {board.dirty > 0 && <Badge tone="pending">{board.dirty} thay đổi chưa lưu</Badge>}
            <Badge tone={server.publishedAt ? "teal" : "outline"}>{server.publishedAt ? `Đã chốt lịch lúc ${formatDateTime(server.publishedAt)}` : "Chưa chốt lịch"}</Badge>
          </div>
        }
        actions={
          <>
            <Button variant="ghost" icon="monitor" href={`/lich-thi-dau?eventId=${eventId}`} target="_blank">
              Mở màn khán giả
            </Button>
            <Button variant="ghost" icon="calendar" onClick={() => setDialog({ kind: "day" })}>
              Sửa ngày
            </Button>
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
        <div className="sb-bar">
          <div className="tabs sb-days">
            {b.days.map((d) => (
              <button key={d.day} type="button" className={cn("tab", d.day === day && "on")} aria-pressed={d.day === day} onClick={() => setDay(d.day)}>
                Ngày {d.day} · {formatDate(d.date).slice(0, 5)}
                <span className="n">{b.slots.filter((s) => s.day === d.day).reduce((n, s) => n + matCount(s, byId), 0)} trận</span>
              </button>
            ))}
          </div>
          <div className="sb-filters">
            <SearchInput value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Tìm VĐV" aria-label="Tìm VĐV trên bảng" />
            <Select value={f.cat} onChange={(e) => setF({ ...f, cat: e.target.value })} aria-label="Lọc theo nội dung" options={[{ value: "all", label: "Mọi nội dung" }, ...bracketCats.map((m) => ({ value: m.categoryId, label: m.categoryName }))]} />
            <Select value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} aria-label="Lọc theo đơn vị" options={[{ value: "all", label: "Mọi đơn vị" }, ...units.map((u) => ({ value: String(u.id), label: u.name }))]} />
          </div>
          {daySlots.length > 0 && (
            <div className="sb-chips" aria-label="Sàn trong ngày (bấm để cuộn tới, thả trận vào để xếp cuối sàn)">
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
            <Button size="sm" variant="ghost" icon="wand" onClick={() => setDialog({ kind: "auto" })}>
              Tự động xếp
            </Button>
            <Button size="sm" variant="ghost" icon="plus" onClick={() => setDialog({ kind: "add" })}>
              Tạo sàn
            </Button>
            <Button size="sm" variant="ghost" disabled={noChanges} onClick={() => setDialog({ kind: "cancel" })}>
              Hủy
            </Button>
            <Access perm={PERMS.SCHEDULES_UPDATE} hide>
              <Button size="sm" variant="dark" disabled={noChanges} loading={board.saving} onClick={board.save} title="Thứ tự trận là bản nháp tới khi chốt lịch; ngày, giờ và thông số sàn áp dụng ngay khi lưu.">
                Lưu nháp
              </Button>
            </Access>
            <Access perm={PERMS.SCHEDULES_PUBLISH} hide>
              <Button size="sm" variant="primary" icon="check" onClick={() => setDialog({ kind: "publish" })}>
                Chốt lịch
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
              <div className="sb-none">
                <div className="t">Ngày này chưa có sàn</div>
                <Button variant="primary" icon="plus" onClick={() => setDialog({ kind: "add" })}>
                  Tạo sàn
                </Button>
              </div>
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
      {dialog?.kind === "edit" && <EditSlotModal board={board} slot={dialog.slot} started={board.started.has(dialog.slot.slotId)} onClose={close} />}
      {dialog?.kind === "delete" && <DeleteSlotModal board={board} slot={dialog.slot} onDone={(m) => toast(m)} onClose={close} />}
      {dialog?.kind === "protected" && <ProtectedSlotModal slot={dialog.slot} byId={byId} onClose={close} />}
      {dialog?.kind === "rounds" && <AssignRoundsModal board={board} slot={dialog.slot} matches={matches} onDone={(m) => toast(m)} onClose={close} />}
      {dialog?.kind === "cancel" && (
        <ConfirmDialog
          title="Bỏ thay đổi chưa lưu"
          eyebrow="Thao tác không hoàn tác"
          body={[`Bỏ ${board.dirty} thay đổi trên lịch từ lần lưu nháp gần nhất. Lịch quay về bản đã lưu.`]}
          confirmLabel="Bỏ thay đổi"
          danger
          onConfirm={() => {
            board.cancel();
            close();
          }}
          onClose={close}
        />
      )}
      {dialog?.kind === "day" &&<EditDayModal board={board} day={{ day, date: dd }} onDone={(m) => toast(m)} onClose={close} />}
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
