import { SignatureBand, type Stat } from "@/components/ui";
import type { MatchDTO } from "@/features/competition/matches";
import type { BoardSlot } from "@/api/competition/schedule";
import { isDefined } from "@/lib/guards";

/** One mat: `n` matches queued, `done` of them played or playing. */
export type TimelineRow = { n: number; done: number };

/** Stats band over a board: mats, matches and how many are played/playing. Queue ids with no match data are not counted. */
export function ScheduleTimeline({ slots, byId }: { slots: BoardSlot[]; byId: Map<string, MatchDTO> }) {
  return (
    <TimelineBand
      rows={slots.map((s) => {
        const found = s.queue.map((id) => byId.get(id)).filter(isDefined);
        return { n: found.length, done: found.filter((m) => m.status !== "SCHEDULED").length };
      })}
    />
  );
}

export function TimelineBand({ rows, stats }: { rows: TimelineRow[]; stats?: Stat[] }) {
  if (!rows.length) return null;
  return (
    <SignatureBand
      kind="timeline"
      stats={
        stats ?? [
          ["Sàn", rows.length],
          ["Trận", rows.reduce((n, s) => n + s.n, 0)],
          ["Đã/đang đấu", rows.reduce((n, s) => n + s.done, 0)],
        ]
      }
    />
  );
}
