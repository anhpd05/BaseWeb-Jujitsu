import { SignatureBand, type Stat } from "@/components/ui";

/** One mat: `n` matches queued, `done` of them played or playing. */
type TimelineRow = { n: number; done: number };

/** Stats band over mats: mats, matches and how many are played/playing. */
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
