"use client";

import { useDndContext, useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Badge, Button, Icon, IconButton, LinkButton } from "@/components/ui";
import type { MatchDTO } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
import { formatDate } from "@/lib/format";
import type { BoardSlot } from "@/api/competition/schedule";
import { POOL, type ScheduleBoard } from "../hooks";
import { dndId, hhmm, isLocked, queueDepth, slotEnd, slotStart, timeAt, type DragData } from "../model";
import { MatchRowHead, SortableMatchRow } from "./SortableMatchRow";

/** Colour class of the n-th mat of a day (6 mat colours, then they repeat). */
export const matColor = (i: number) => `mc${(i % 6) + 1}`;

/** Matches of a mat that still have data, with their place in the queue (planned times count from it). */
const queued = (s: BoardSlot, byId: Map<string, MatchDTO>) => s.queue.map((id, i) => ({ m: byId.get(id), i })).filter((x): x is { m: MatchDTO; i: number } => !!x.m);

/** One mat of the schedule board: header with times and actions, then its queue as sortable rows. Drop target for matches and category rounds. */
export function MatColumn({ s, color, date, byId, numbers, visible, started, noMatch, onClear, board, onDialog }: {
  s: BoardSlot;
  color: string;
  date: string;
  byId: Map<string, MatchDTO>;
  /** Bout number of each match once published (draftBoutNumbers). */
  numbers: Map<string, number>;
  visible: (m: MatchDTO) => boolean;
  started: boolean;
  noMatch: string;
  onClear: () => void;
  board: ScheduleBoard;
  onDialog: (kind: "edit" | "delete" | "protected" | "rounds") => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: dndId.slot(s.slotId) });
  // Đang kéo qua một dòng của sàn này cũng tính là đang ở trên sàn: sàn đã bắt đầu thì viền đỏ báo sẽ bị từ chối.
  const { active, over } = useDndContext();
  const overData = over?.data.current as DragData | undefined;
  const hovered = isOver || (!!active && overData?.type === "match" && overData.slotId === s.slotId);
  const items = queued(s, byId);
  const shown = items.filter(({ m }) => visible(m));
  const cur = items.find(({ m }) => m.status === "FIGHTING")?.m;
  const end = slotEnd(s, queueDepth(s, byId));
  const delay = s.delayMinutes ? ` · trễ ${s.delayMinutes > 0 ? "+" : ""}${s.delayMinutes}'` : "";

  return (
    <section ref={setNodeRef} id={`mat-${s.slotId}`} className={cn("sb-col", color, hovered && started ? "is-blocked" : isOver && "is-over")} aria-label={s.name}>
      <header className="sb-col-h">
        <div className="sb-col-t">
          <h2 className="nm">{s.name}</h2>
          <span className="sb-n">{items.length} trận</span>
          {cur ? <Badge tone="live">#{cur.bout} đang đấu</Badge> : started && <Badge tone="outline">Đã bắt đầu</Badge>}
          <div className="sb-col-acts">
            {!started && (
              <Button size="sm" variant="ghost" icon="plus" onClick={() => onDialog("rounds")}>
                Nội dung
              </Button>
            )}
            <IconButton icon="edit" label={started ? "Đổi tên sàn" : "Sửa sàn"} onClick={() => onDialog("edit")} />
            <IconButton icon="trash" label="Xóa sàn" tone="red" onClick={() => onDialog(items.some(({ m }) => isLocked(m)) ? "protected" : "delete")} />
          </div>
        </div>
        <div className="sb-col-m">
          <span>
            <Icon name="clock" />
            <b>
              {hhmm(slotStart(s)).slice(0, 5)} → {hhmm(end)}
            </b>
          </span>
          <span>
            {s.matchMin}&apos;/trận · nghỉ {s.restMin}&apos;{delay}
          </span>
          <span>{formatDate(date)}</span>
          {end >= 1440 && <Badge tone="red">Vượt 24 giờ</Badge>}
        </div>
      </header>
      <MatchRowHead />
      <div className="sb-list">
        <SortableContext id={s.slotId} items={shown.map(({ m }) => dndId.match(m.id))} strategy={verticalListSortingStrategy}>
          {shown.map(({ m, i }) => (
            <SortableMatchRow
              key={m.id}
              m={m}
              slotId={s.slotId}
              no={numbers.get(m.id)}
              // Sàn đã bắt đầu giữ đúng vị trí đã chốt (có thể có chỗ trống), nên giờ lấy theo BE thay vì theo thứ tự trong mảng.
              time={started && m.time ? m.time : timeAt(s, i)}
              locked={started || isLocked(m)}
              onRemove={() => board.ops.moveTo(m.id, POOL)}
            />
          ))}
        </SortableContext>
        {items.length === 0 && <div className="sc-empty">Kéo trận hoặc cả nội dung từ cột “Chưa xếp sàn” vào đây, hoặc bấm “Nội dung”.</div>}
        {items.length > 0 && shown.length === 0 && (
          <div className="sc-empty">
            {noMatch} <LinkButton onClick={onClear}>Xóa bộ lọc</LinkButton>
          </div>
        )}
      </div>
    </section>
  );
}

/** Mat shortcut above the board: click scrolls to the mat, dropping a match or a round on it appends to the mat's queue. */
export function MatChip({ s, color, count, started }: { s: BoardSlot; color: string; count: number; started: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: dndId.chip(s.slotId) });
  return (
    <button
      ref={setNodeRef}
      type="button"
      className={cn("sb-chip", color, isOver && (started ? "is-blocked" : "is-over"))}
      onClick={() => document.getElementById(`mat-${s.slotId}`)?.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" })}
    >
      {started && <Icon name="lockSm" />}
      {s.name}
      <span className="sb-n">{count}</span>
    </button>
  );
}

/** Đếm các trận còn dữ liệu trên sàn, bỏ qua mã trận đã bị xóa. */
export const matCount = (s: BoardSlot, byId: Map<string, MatchDTO>) => s.queue.reduce((count, id) => count + Number(byId.has(id)), 0);
