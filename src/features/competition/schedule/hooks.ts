"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useToast } from "@/store/toast";
import type { MatchDTO } from "@/features/competition/matches";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/schedule";
import type { Board, BoardSlot, ScheduleState } from "@/api/competition/schedule";
import { isLocked } from "./model";

export const scheduleKeys = { byEvent: (eventId: string) => ["schedule", eventId] as const };

// Bảng xếp sàn của giải; chờ có eventId (rỗng khi danh sách giải chưa tải xong).
export const useSchedule = (eventId: string) => useQuery({ queryKey: scheduleKeys.byEvent(eventId), queryFn: () => api.getSchedule(eventId), enabled: eventId !== "" });

/** Đích "danh sách chưa xếp" của `ops.moveTo`. */
export const POOL = "pool";

// Id sàn tạm do FE tự đặt cho sàn chưa lưu: tiền tố "new-" để không lẫn với id số của BE (schedule.ts gửi id null cho sàn này).
let newSlotSeq = 0;
const newSlotId = () => `new-${Date.now().toString(36)}-${++newSlotSeq}`;

export type AutoAssignInput = {
  day: number;
  mats: number;
  startTimes: string[];
  matchMin: number;
  restMin: number;
  cap: number | null;
  matchIds: string[];
};

// Bảng nháp gắn với giải đang sửa: đổi giải thì bản nháp của giải cũ không hiện, không lưu, không chốt nhầm sang giải mới.
type Draft = { eventId: string; board: Board; dirty: number };

const clone = (b: Board): Board => ({ days: b.days.map((d) => ({ ...d })), slots: b.slots.map((s) => ({ ...s, queue: [...s.queue] })) });

/**
 * Editable draft of the mat board. Every change stays local (and counts as "unsaved") until `save`;
 * `cancel` drops it. `matches` provides statuses so played matches stay where they are.
 */
export function useScheduleBoard(eventId: string, matches: MatchDTO[]) {
  const toast = useToast();
  const qc = useQueryClient();
  const { data: server } = useSchedule(eventId);
  const [draftState, setDraft] = useState<Draft | null>(null);
  const draft = draftState?.eventId === eventId ? draftState : null;
  // Giờ lưu và cảnh báo BE trả sau lần lưu / chốt gần nhất, gắn với giải để đổi giải thì không hiện nhầm.
  const [saved, setSaved] = useState<{ eventId: string; at: string | null; warnings: string[] }>({ eventId: "", at: null, warnings: [] });
  const byId = new Map(matches.map((m) => [m.id, m]));

  // Sàn "đã bắt đầu" (BE): có trận đã chốt trên sàn đang/đã đấu. Sàn đó chỉ đổi được tên, hàng đợi luôn là hàng đợi đã chốt.
  const started = new Set(matches.filter((m) => m.slotId !== null && isLocked(m)).map((m) => m.slotId!));
  const publishedQueue = (slotId: string) =>
    matches
      .filter((m) => m.slotId === slotId)
      .sort((a, b) => (a.queuePosition ?? Infinity) - (b.queuePosition ?? Infinity))
      .map((m) => m.id);
  const fromServer = (s: ScheduleState): Board => {
    const b = clone(s);
    b.slots.forEach((x) => {
      if (started.has(x.slotId)) x.queue = publishedQueue(x.slotId);
    });
    return b;
  };
  const board = draft?.board ?? (server ? fromServer(server) : null);

  /** Applies a change to a fresh copy of the current board. Return false to cancel it. */
  const edit = (fn: (b: Board) => void | false) => {
    if (!board) return;
    const next = clone(board);
    if (fn(next) === false) return;
    setDraft({ eventId, board: next, dirty: (draft?.dirty ?? 0) + 1 });
  };
  const slot = (b: Board, id: string) => b.slots.find((s) => s.slotId === id)!;
  /** True (with a toast) when the mat has started: only its name may change. */
  const refuse = (b: Board, slotId: string) => {
    if (!started.has(slotId)) return false;
    toast(`${slot(b, slotId).name} đã bắt đầu thi đấu, chỉ được đổi tên.`, "err");
    return true;
  };

  // Gửi về giải sở hữu bảng (không phải giải đang chọn lúc phản hồi về).
  const saveM = useApiMutation((v: { eventId: string; board: Board }) => api.saveSchedule(v.eventId, v.board), {
    success: () => "Đã lưu bảng xếp sàn. Thứ tự trận trên sàn là bản nháp tới khi chốt lịch; ngày, giờ và thông số sàn đã áp dụng ngay.",
  });
  const publishM = useApiMutation((v: { eventId: string; board: Board; scope: "day" | "all"; day: number }) => api.publishSchedule(v.eventId, v.board, v.scope, v.day), {
    success: () => "Đã chốt lịch.",
  });

  const ops = {
    /** Moves a match to `index` of a mat (end when omitted) or back to the pool (`to` = POOL). Within one mat this reorders it. */
    moveTo(matchId: string, to: string, index?: number) {
      edit((b) => {
        // Trận đã/đang đấu giữ nguyên chỗ (kể cả trận đấu xong mà chưa từng lên sàn: không đưa lên sàn được).
        const m = byId.get(matchId);
        if (m && isLocked(m)) return false;
        const from = b.slots.find((s) => s.queue.includes(matchId));
        if (from && refuse(b, from.slotId)) return false;
        if (to !== POOL && to !== from?.slotId && refuse(b, to)) return false;
        if (!from && to === POOL) return false;
        if (from) {
          const i = from.queue.indexOf(matchId);
          if (from.slotId === to && Math.min(index ?? from.queue.length - 1, from.queue.length - 1) === i) return false;
          from.queue.splice(i, 1);
        }
        if (to === POOL) return;
        const q = slot(b, to).queue;
        q.splice(Math.min(index ?? q.length, q.length), 0, matchId);
      });
    },
    /** Puts several matches (one category round) on a mat at `index` (end when omitted); played matches and started mats keep theirs. Returns how many moved. */
    placeMany(matchIds: string[], to: string, index?: number) {
      let moved = 0;
      edit((b) => {
        if (refuse(b, to)) return false;
        const target = slot(b, to);
        const ids = matchIds.filter((id) => {
          const m = byId.get(id);
          const cur = b.slots.find((s) => s.queue.includes(id));
          return !!m && !isLocked(m) && cur !== target && !(cur && started.has(cur.slotId));
        });
        if (!ids.length) return false;
        b.slots.forEach((s) => (s.queue = s.queue.filter((id) => !ids.includes(id))));
        target.queue.splice(Math.min(index ?? target.queue.length, target.queue.length), 0, ...ids);
        moved = ids.length;
      });
      return moved;
    },
    setSlot(slotId: string, patch: Partial<BoardSlot>) {
      edit((b) => {
        const s = slot(b, slotId);
        const changed = (Object.keys(patch) as (keyof BoardSlot)[]).filter((k) => patch[k] !== s[k]);
        if (!changed.length || (changed.some((k) => k !== "name") && refuse(b, slotId))) return false;
        Object.assign(s, patch);
      });
    },
    addSlot(date: string, startTime: string): number {
      let dayNo = 0;
      edit((b) => {
        let d = b.days.find((x) => x.date === date);
        if (!d) {
          // Ngày có thể có khoảng trống nên lấy số lớn nhất + 1.
          d = { day: Math.max(0, ...b.days.map((x) => x.day)) + 1, date };
          b.days.push(d);
        }
        dayNo = d.day;
        const n = b.slots.filter((s) => s.day === d.day).length + 1;
        b.slots.push({ slotId: newSlotId(), name: `Sàn ${n}`, day: d.day, startTime, matchMin: 6, restMin: 2, delayMinutes: 0, maxMatches: 30, queue: [] });
      });
      return dayNo;
    },
    deleteSlot(slotId: string) {
      edit((b) => (refuse(b, slotId) ? false : void (b.slots = b.slots.filter((s) => s.slotId !== slotId))));
    },
    editDay(day: number, date: string) {
      edit((b) => void (b.days.find((d) => d.day === day)!.date = date));
    },
    /**
     * Picked category rounds: their matches still in the pool join this mat. Unpicked ones leave it. Matches already on
     * another mat stay there (move them by drag and drop), played ones never move.
     */
    assignRounds(slotId: string, groups: { key: string; matchIds: string[] }[], picked: Set<string>) {
      edit((b) => {
        if (refuse(b, slotId)) return false;
        const target = slot(b, slotId);
        groups.forEach((g) =>
          g.matchIds.forEach((id) => {
            const m = byId.get(id);
            if (!m || isLocked(m)) return;
            const cur = b.slots.find((s) => s.queue.includes(id));
            if (picked.has(g.key) && !cur) target.queue.push(id);
            if (!picked.has(g.key) && cur === target) target.queue = target.queue.filter((x) => x !== id);
          }),
        );
      });
    },
    /** Spreads the picked matches across the day's mats in turn, creating mats as needed. */
    autoAssign(p: AutoAssignInput) {
      const warns: string[] = [];
      let placed = 0;
      edit((b) => {
        // Sàn đã bắt đầu bị bỏ qua: không đổi giờ, không thêm trận.
        const dayMats = () => b.slots.filter((s) => s.day === p.day);
        const skipped = dayMats().filter((s) => started.has(s.slotId));
        const idle = () => dayMats().filter((s) => !started.has(s.slotId));
        for (let i = idle().length; i < p.mats; i++)
          b.slots.push({ slotId: newSlotId(), name: `Sàn ${dayMats().length + 1}`, day: p.day, startTime: p.startTimes[0], matchMin: p.matchMin, restMin: p.restMin, delayMinutes: 0, maxMatches: 30, queue: [] });
        const mats = idle().slice(0, p.mats);
        if (skipped.length) warns.push(`${skipped.map((s) => s.name).join(", ")} đã bắt đầu thi đấu nên được bỏ qua.`);
        mats.forEach((s, i) => Object.assign(s, { startTime: p.startTimes[i] ?? p.startTimes[0], matchMin: p.matchMin, restMin: p.restMin, ...(p.cap ? { maxMatches: p.cap } : {}) }));
        // maxMatches null = sàn không giới hạn số trận.
        const full = (s: BoardSlot) => s.maxMatches !== null && s.queue.length >= s.maxMatches;
        let left = 0;
        let k = 0;
        p.matchIds.forEach((id) => {
          let tries = 0;
          while (tries < mats.length && full(mats[k % mats.length])) {
            k++;
            tries++;
          }
          if (tries >= mats.length) return left++;
          mats[k % mats.length].queue.push(id);
          placed++;
          k++;
        });
        if (left) warns.push(`${left} trận chưa xếp được vì các sàn đã đạt trần số trận.`);
        const incomplete = p.matchIds.filter((id) => !byId.get(id)?.red.known || !byId.get(id)?.blue.known).length;
        if (incomplete) warns.push(`${incomplete} trận còn chờ người thắng vòng trước — vẫn được xếp nhưng chưa đủ góc.`);
      });
      return { placed, warns };
    },
  };

  return {
    board,
    dirty: draft?.dirty ?? 0,
    savedAt: saved.eventId === eventId ? saved.at : null,
    /** Cảnh báo của BE sau lần lưu / chốt gần nhất. */
    warnings: saved.eventId === eventId ? saved.warnings : [],
    /** Mats that have started (a published match there is playing or played): only their name may change. */
    started,
    ops,
    saving: saveM.isPending,
    save() {
      if (!board) return;
      const owner = eventId;
      saveM.mutate(
        { eventId: owner, board },
        {
          onSuccess: (r) => {
            // Bảng BE trả về đã có id sàn thật: đặt thẳng vào cache để bảng không nháy về bản cũ trước khi tải lại.
            qc.setQueryData(scheduleKeys.byEvent(owner), r.state);
            const t = new Date();
            setSaved({ eventId: owner, at: `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`, warnings: r.warnings ?? [] });
            setDraft((d) => (d?.eventId === owner ? null : d));
          },
        },
      );
    },
    cancel() {
      setDraft(null);
      toast("Đã hủy các thay đổi chưa lưu.");
    },
    publishing: publishM.isPending,
    publish(scope: "day" | "all", day: number, done: (r: api.PublishResult) => void) {
      if (!board) return;
      const owner = eventId;
      publishM.mutate(
        { eventId: owner, board, scope, day },
        {
          onSuccess: (r) => {
            setSaved((s) => ({ eventId: owner, at: s.eventId === owner ? s.at : null, warnings: r.warnings ?? [] }));
            // Chốt lịch cũng lưu bảng và cấp id sàn thật: giữ bản nháp tới khi bảng mới tải xong.
            void qc.invalidateQueries({ queryKey: scheduleKeys.byEvent(owner) }).then(() => setDraft((d) => (d?.eventId === owner ? null : d)));
            done(r);
          },
        },
      );
    },
  };
}

export type ScheduleBoard = ReturnType<typeof useScheduleBoard>;
