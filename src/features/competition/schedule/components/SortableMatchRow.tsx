"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { SyntheticEvent } from "react";
import { Icon, IconButton } from "@/components/ui";
import { scoreLabel, type MatchDTO } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
import { dndId, isLocked, roundTone, type DragData } from "../model";

/** The two corners of a match: name, birth year and club; the winner is marked once the match is over. */
export function MatchPair({ m }: { m: MatchDTO }) {
  return (
    <div className="sb-pair">
      {(["red", "blue"] as const).map((k) => (
        <div key={k} className={cn("sb-side", m[k].state && `is-${m[k].state}`)}>
          <i className={`dot ${k === "red" ? "r" : "b"}`} />
          <span className="nm">{m[k].name}</span>
          <span className="sub">
            {m[k].year} {m[k].unitShort}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Round of a match as a coloured tag: final, semi-final and quarter-final stand out from earlier rounds. */
export function RoundPill({ m }: { m: MatchDTO }) {
  return <span className={`sb-pill t-${roundTone(m)}`}>{m.roundLabel}</span>;
}

/** Column headers matching SortableMatchRow's grid. */
export function MatchRowHead() {
  return (
    <div className="sb-thead" aria-hidden>
      <span className="sb-c-no">Số</span>
      <span className="sb-c-rd">Vòng</span>
      <span className="sb-c-cat">Nội dung</span>
      <span className="sb-c-nm">Họ tên</span>
      <span className="sb-c-yr">Năm</span>
      <span className="sb-c-un">Đơn vị</span>
      <span className="sb-c-tm">Giờ</span>
    </div>
  );
}

const stop = (e: SyntheticEvent) => e.stopPropagation();
/** Keeps a button inside a draggable row from starting a drag (mouse, touch or Space/Enter). */
export const noDrag = { onMouseDown: stop, onTouchStart: stop, onKeyDown: stop };

/**
 * One match on a mat, laid out like a schedule sheet: bout number, round, category (small), the two athletes on their
 * own lines with birth year and club, then the planned time and status. The whole row drags; `locked` rows (played, or
 * on a mat that has started) cannot move. `no` is the bout number the match gets when the schedule is published.
 */
export function SortableMatchRow({ m, slotId, no, time, locked, onRemove }: { m: MatchDTO; slotId: string; no: number | undefined; time: string; locked: boolean; onRemove: () => void }) {
  const data: DragData = { type: "match", matchId: m.id, slotId };
  const { attributes, listeners, setNodeRef, transform, transition, isDragging, isOver, active } = useSortable({ id: dndId.match(m.id), data, disabled: locked });
  // Trong cùng sàn các dòng tự dịch chỗ; kéo từ nơi khác vào thì vạch ở mép trên báo trận sẽ chen vào trước dòng này.
  // Dòng khóa (sàn đã bắt đầu) không nhận trận nên không vẽ vạch.
  const from = active?.data.current as DragData | undefined;
  const dropMark = !locked && isOver && !!from && !(from.type === "match" && from.slotId === slotId);
  const status = m.status === "FIGHTING" ? "Đang đấu" : m.status === "FINISHED" ? `Xong · ${scoreLabel(m)}` : null;
  // Số khác số đã chốt (hoặc chưa có) là số dự kiến: cố định khi chốt lịch.
  const draftNo = no !== undefined && no !== m.bout;
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn("sb-row", !locked && "is-draggable", m.status === "FIGHTING" && "is-live", m.status === "FINISHED" && "is-done", isDragging && "is-drag", dropMark && "is-mark")}
      {...(locked ? {} : { ...attributes, ...listeners, "aria-label": `Trận ${no ?? "chưa có số"}, ${m.roundLabel} ${m.categoryName}: ${m.red.name} gặp ${m.blue.name}. Kéo để xếp lại.` })}
    >
      <span className="sb-grip" aria-hidden>
        <Icon name={locked ? "lockSm" : "grip"} />
      </span>
      <span className={cn("sb-c-no", draftNo && "is-est")} title={draftNo ? "Số dự kiến, cố định khi chốt lịch" : undefined}>
        {no ?? "—"}
      </span>
      <span className="sb-c-rd">
        <RoundPill m={m} />
      </span>
      <span className="sb-c-cat">{m.categoryName}</span>
      {(["red", "blue"] as const).map((k) => {
        const side = cn(k === "red" ? "sd-r" : "sd-b", m[k].state && `is-${m[k].state}`);
        return [
          <span key={`${k}-nm`} className={cn("sb-c-nm", side)} title={m[k].name}>
            {m[k].name}
          </span>,
          <span key={`${k}-yr`} className={cn("sb-c-yr", side)}>
            {m[k].year}
          </span>,
          <span key={`${k}-un`} className={cn("sb-c-un", side)} title={m[k].unit}>
            {m[k].unitShort}
          </span>,
        ];
      })}
      <span className="sb-c-tm">
        {time}
        {status && <small className={cn(m.status === "FIGHTING" && "is-live")}>{status}</small>}
      </span>
      <span className="sb-c-act">{!locked && !isLocked(m) && <IconButton icon="x" label="Đưa về danh sách chưa xếp" size={26} onClick={onRemove} {...noDrag} />}</span>
    </div>
  );
}
