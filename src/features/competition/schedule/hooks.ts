"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useToast } from "@/components/ui";
import type { MatchDTO } from "@/features/competition/matches";
import { useApiMutation } from "@/lib/query";
import * as api from "@/api/competition/schedule";
import type { Board, BoardSlot } from "@/api/competition/schedule";
import { isLocked } from "./model";

export const scheduleKeys = { byEvent: (eventId: string) => ["schedule", eventId] as const };

export const useSchedule = (eventId: string) => useQuery({ queryKey: scheduleKeys.byEvent(eventId), queryFn: () => api.getSchedule(eventId) });

export type AutoAssignInput = {
  day: number;
  mats: number;
  startTimes: string[];
  matchMin: number;
  restMin: number;
  cap: number | null;
  matchIds: string[];
};

const clone = (b: Board): Board => ({ days: b.days.map((d) => ({ ...d })), slots: b.slots.map((s) => ({ ...s, queue: [...s.queue] })) });

/**
 * Editable draft of the mat board. Every change stays local (and counts as "unsaved") until `save`;
 * `cancel` drops it. `matches` provides statuses so played matches stay where they are.
 */
export function useScheduleBoard(eventId: string, matches: MatchDTO[]) {
  const toast = useToast();
  const { data: server } = useSchedule(eventId);
  const [draft, setDraft] = useState<Board | null>(null);
  const [dirty, setDirty] = useState(0);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const board = draft ?? (server ? clone(server) : null);
  const byId = new Map(matches.map((m) => [m.id, m]));

  /** Applies a change to a fresh copy of the current board. Return false to cancel it. */
  const edit = (fn: (b: Board) => void | false) => {
    if (!board) return;
    const next = clone(board);
    if (fn(next) === false) return;
    setDraft(next);
    setDirty((n) => n + 1);
  };
  const slot = (b: Board, id: string) => b.slots.find((s) => s.slotId === id)!;

  const saveM = useApiMutation((b: Board) => api.saveSchedule(eventId, b), { success: () => "Đã lưu bảng xếp sàn (bản nháp). Lịch khán giả chưa thay đổi cho tới khi chốt." });
  const publishM = useApiMutation((v: { board: Board; scope: "day" | "all"; day: number }) => api.publishSchedule(eventId, v.board, v.scope, v.day), {
    success: (_, r) => (r.ok ? "Đã chốt lịch." : ""),
  });

  const ops = {
    move(slotId: string, i: number, dir: -1 | 1) {
      edit((b) => {
        const s = slot(b, slotId);
        const j = i + dir;
        if (j < 0 || j >= s.queue.length) return false;
        if (isLocked(byId.get(s.queue[j])!)) {
          toast("Không thể đổi chỗ với trận đã/đang đấu.", "err");
          return false;
        }
        [s.queue[i], s.queue[j]] = [s.queue[j], s.queue[i]];
      });
    },
    toPool(slotId: string, matchId: string) {
      edit((b) => {
        const s = slot(b, slotId);
        s.queue = s.queue.filter((id) => id !== matchId);
      });
    },
    place(matchId: string, slotId: string) {
      edit((b) => void slot(b, slotId).queue.push(matchId));
    },
    setSlot(slotId: string, patch: Partial<BoardSlot>) {
      edit((b) => void Object.assign(slot(b, slotId), patch));
    },
    addSlot(date: string, startTime: string): number {
      let dayNo = 0;
      edit((b) => {
        let d = b.days.find((x) => x.date === date);
        if (!d) {
          d = { day: b.days.length + 1, date };
          b.days.push(d);
        }
        dayNo = d.day;
        const n = b.slots.filter((s) => s.day === d.day).length + 1;
        b.slots.push({ slotId: `S${d.day}-${n}-${Date.now() % 1000}`, name: `Sàn ${n}`, day: d.day, startTime, matchMin: 6, restMin: 2, delayMinutes: 0, maxMatches: 30, queue: [] });
      });
      return dayNo;
    },
    deleteSlot(slotId: string) {
      edit((b) => void (b.slots = b.slots.filter((s) => s.slotId !== slotId)));
    },
    editDay(day: number, date: string) {
      edit((b) => void (b.days.find((d) => d.day === day)!.date = date));
    },
    /** Puts every match of the picked category rounds on this mat; unpicked ones leave it (played ones stay). */
    assignRounds(slotId: string, groups: { key: string; matchIds: string[] }[], picked: Set<string>) {
      edit((b) => {
        const target = slot(b, slotId);
        groups.forEach((g) =>
          g.matchIds.forEach((id) => {
            if (isLocked(byId.get(id)!)) return;
            const cur = b.slots.find((s) => s.queue.includes(id));
            if (picked.has(g.key) && cur !== target) {
              if (cur) cur.queue = cur.queue.filter((x) => x !== id);
              target.queue.push(id);
            }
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
        let mats = b.slots.filter((s) => s.day === p.day);
        for (let i = mats.length; i < p.mats; i++)
          b.slots.push({ slotId: `S${p.day}-${i + 1}-${Date.now() % 1000}`, name: `Sàn ${i + 1}`, day: p.day, startTime: p.startTimes[0], matchMin: p.matchMin, restMin: p.restMin, delayMinutes: 0, maxMatches: 30, queue: [] });
        mats = b.slots.filter((s) => s.day === p.day).slice(0, p.mats);
        mats.forEach((s, i) => Object.assign(s, { startTime: p.startTimes[i] ?? p.startTimes[0], matchMin: p.matchMin, restMin: p.restMin, ...(p.cap ? { maxMatches: p.cap } : {}) }));
        let left = 0;
        let k = 0;
        p.matchIds.forEach((id) => {
          let tries = 0;
          while (tries < mats.length && mats[k % mats.length].queue.length >= mats[k % mats.length].maxMatches) {
            k++;
            tries++;
          }
          if (tries >= mats.length) return left++;
          mats[k % mats.length].queue.push(id);
          placed++;
          k++;
        });
        if (left) warns.push(`${left} trận chưa xếp được vì các sàn đã đạt trần ${p.cap} trận.`);
        const incomplete = p.matchIds.filter((id) => !byId.get(id)?.red.known || !byId.get(id)?.blue.known).length;
        if (incomplete) warns.push(`${incomplete} trận còn chờ người thắng vòng trước — vẫn được xếp nhưng chưa đủ góc.`);
      });
      return { placed, warns };
    },
  };

  return {
    board,
    dirty,
    savedAt,
    ops,
    saving: saveM.isPending,
    save() {
      if (!board) return;
      saveM.mutate(board, {
        onSuccess: () => {
          setDraft(null);
          setDirty(0);
          const t = new Date();
          setSavedAt(`${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`);
        },
      });
    },
    cancel() {
      setDraft(null);
      setDirty(0);
      toast("Đã hủy các thay đổi chưa lưu.");
    },
    publishing: publishM.isPending,
    publish(scope: "day" | "all", day: number, done: (r: api.PublishResult) => void) {
      if (!board) return;
      publishM.mutate(
        { board, scope, day },
        {
          onSuccess: (r) => {
            setDraft(null);
            setDirty(0);
            if (!r.ok) toast("Chốt lịch lỗi đồng bộ — xem cảnh báo trên bảng.", "err");
            done(r);
          },
        },
      );
    },
  };
}

export type ScheduleBoard = ReturnType<typeof useScheduleBoard>;
