"use client";

import { useDraggable, useDroppable } from "@dnd-kit/core";
import { useState } from "react";
import { Badge, Icon, LinkButton, Select, WarnChip } from "@/components/ui";
import { useToast } from "@/store/toast";
import type { MatchDTO } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
import type { BoardSlot } from "@/api/competition/schedule";
import type { ScheduleBoard } from "../hooks";
import { dndId, isLocked, type DragData } from "../model";
import { roundGroups } from "./ScheduleModals";
import { MatchPair, noDrag, RoundPill } from "./SortableMatchRow";

const ready = (m: MatchDTO) => m.red.known && m.blue.known;

/**
 * Matches not on any mat, grouped by category round. Drag one match, or a round's header to move the whole round;
 * the header's "Xếp vào…" does the same without dragging. Also the drop target that takes matches off their mat.
 */
export function PoolPanel({ pool, visible, mats, started, board, noMatch, onClear }: {
  /** Schedulable matches not on any mat. */
  pool: MatchDTO[];
  visible: (m: MatchDTO) => boolean;
  /** Mats of the day being edited. */
  mats: BoardSlot[];
  started: Set<string>;
  board: ScheduleBoard;
  noMatch: string;
  onClear: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: dndId.pool });
  const shown = pool.filter(visible).sort((x, y) => x.categoryOrder - y.categoryOrder || x.roundNumber - y.roundNumber);
  const groups = roundGroups(shown);
  const byId = new Map(shown.map((m) => [m.id, m]));
  const nReady = pool.filter((m) => ready(m) && !isLocked(m)).length;
  const nWait = pool.filter((m) => !ready(m)).length;

  return (
    <aside ref={setNodeRef} className={cn("sb-pool", isOver && "is-over")} aria-label="Trận chưa xếp sàn">
      <div className="sb-pool-h">
        <h2>Chưa xếp sàn</h2>
        <span className="sc-count">
          {nReady} sẵn sàng · {nWait} chờ vòng trước
        </span>
      </div>
      <div className="sb-pool-list">
        {shown.length === 0 && (
          <div className="sc-empty">
            {pool.length === 0 ? (
              "Không có trận chưa xếp sàn."
            ) : (
              <>
                {noMatch} <LinkButton onClick={onClear}>Xóa bộ lọc</LinkButton>
              </>
            )}
          </div>
        )}
        {groups.map((g) => (
          <PoolGroup key={g.key} groupKey={g.key} matches={g.matchIds.map((id) => byId.get(id)!)} mats={mats} started={started} board={board} />
        ))}
      </div>
    </aside>
  );
}

function PoolGroup({ groupKey, matches, mats, started, board }: { groupKey: string; matches: MatchDTO[]; mats: BoardSlot[]; started: Set<string>; board: ScheduleBoard }) {
  const toast = useToast();
  const [open, setOpen] = useState(true);
  const first = matches[0];
  const draft = first.categoryBracket === "draft";
  const label = `${first.categoryName} · ${first.roundLabel}`;
  // Trận đã đấu không lên sàn được, nên nhóm chỉ kéo các trận còn lại; nhóm không còn trận nào thì khóa như nhóm nháp.
  const ids = matches.filter((m) => !isLocked(m)).map((m) => m.id);
  const fixed = draft || ids.length === 0;
  const data: DragData = { type: "group", matchIds: ids, label };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: dndId.group(groupKey), data, disabled: fixed });
  const place = (slotId: string) => {
    const n = board.ops.placeMany(ids, slotId);
    if (n) toast(`Đã xếp ${n} trận ${label} vào ${mats.find((s) => s.slotId === slotId)?.name}.`);
  };

  return (
    <div className={cn("sb-g", isDragging && "is-drag")}>
      <div
        ref={setNodeRef}
        className={cn("sb-g-h", !fixed && "is-draggable")}
        {...(fixed ? {} : { ...attributes, ...listeners, "aria-label": `Kéo cả ${label} (${ids.length} trận) vào sàn` })}
      >
        <span className="sb-grip" aria-hidden title={fixed ? (draft ? "Công khai sơ đồ trước khi xếp sàn" : "Các trận của vòng này đã đấu") : undefined}>
          <Icon name={fixed ? "lockSm" : "grip"} />
        </span>
        <div className="sb-g-t">
          <RoundPill m={first} />
          <b>{first.categoryName}</b>
          <span className="sb-n">{matches.length} trận</span>
        </div>
        <button type="button" className="sb-g-tg" aria-expanded={open} aria-label={open ? `Thu gọn ${label}` : `Mở ${label}`} onClick={() => setOpen(!open)} {...noDrag}>
          <Icon name={open ? "chevU" : "chevD"} />
        </button>
      </div>
      {draft ? (
        <div className="fhelp">Công khai sơ đồ trước khi xếp sàn.</div>
      ) : fixed ? null : (
        <Select
          value=""
          className="sb-g-to"
          aria-label={`Xếp ${label} vào sàn`}
          onChange={(e) => e.target.value && place(e.target.value)}
          options={[{ value: "", label: "Xếp cả vòng vào sàn…" }, ...mats.filter((s) => !started.has(s.slotId)).map((s) => ({ value: s.slotId, label: s.name }))]}
        />
      )}
      {open && matches.map((m) => <PoolMatch key={m.id} m={m} disabled={draft || isLocked(m)} />)}
    </div>
  );
}

function PoolMatch({ m, disabled }: { m: MatchDTO; disabled: boolean }) {
  const data: DragData = { type: "match", matchId: m.id };
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: dndId.match(m.id), data, disabled });
  return (
    <div
      ref={setNodeRef}
      className={cn("sb-it", !disabled && "is-draggable", !ready(m) && "is-wait", isDragging && "is-drag")}
      {...(disabled ? {} : { ...attributes, ...listeners, "aria-label": `Kéo trận ${m.roundLabel} ${m.categoryName}: ${m.red.name} gặp ${m.blue.name}` })}
    >
      {!disabled && (
        <span className="sb-grip" aria-hidden>
          <Icon name="grip" />
        </span>
      )}
      <div className="sb-it-b">
        <MatchPair m={m} />
        {isLocked(m) ? <Badge>Đã đấu, không xếp sàn</Badge> : !ready(m) && <Badge>Chờ vòng trước</Badge>}
        {m.bout && <WarnChip tone="grey" icon={false}>Lịch cũ #{m.bout} · cần xếp lại</WarnChip>}
      </div>
    </div>
  );
}
