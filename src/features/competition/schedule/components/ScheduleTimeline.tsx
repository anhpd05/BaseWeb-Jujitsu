import { SignatureBand } from "@/components/ui";
import type { MatchDTO } from "@/features/competition/matches";
import type { BoardSlot } from "@/api/competition/schedule";
import { slotPace, slotStart } from "../model";

export type TimelineRow = { name: string; start: number; n: number; per: number; done: number };

/** Signature band over a board: one bar per mat. */
export function ScheduleTimeline({ day, slots, byId }: { day: number; slots: BoardSlot[]; byId: Map<string, MatchDTO> }) {
  return <TimelineBand day={day} rows={slots.map((s) => ({ name: s.name, start: slotStart(s), n: s.queue.length, per: slotPace(s), done: s.queue.filter((id) => byId.get(id)?.status !== "SCHEDULED").length }))} />;
}

/** One bar per mat across 07:00–20:00; solid part = played/playing, red line = now on day 1. */
export function TimelineBand({ day, rows, caption, stats }: { day: number; rows: TimelineRow[]; caption?: string; stats?: [string, React.ReactNode][] }) {
  if (!rows.length) return null;
  const W = 520;
  const H = rows.length * 20 + 26;
  const t0 = 7 * 60;
  const t1 = 20 * 60;
  const X = (m: number) => 10 + ((m - t0) / (t1 - t0)) * (W - 20);
  const font = { fontSize: 10, fill: "currentColor", style: { fontFamily: "var(--f-display)" } };
  const now = day === 1 ? 570 : null;

  return (
    <SignatureBand
      kind="timeline"
      visual={
        <svg viewBox={`0 0 ${W} ${H}`} className="tl" preserveAspectRatio="xMinYMid meet">
          {[8, 10, 12, 14, 16, 18, 20].map((t) => (
            <g key={t}>
              <line x1={X(t * 60)} y1={4} x2={X(t * 60)} y2={H - 16} stroke="currentColor" strokeOpacity={0.12} />
              <text x={X(t * 60)} y={H - 3} textAnchor="middle" fillOpacity={0.55} {...font}>
                {String(t).padStart(2, "0")}h
              </text>
            </g>
          ))}
          {rows.map((s, i) => {
            const y = 6 + i * 20;
            const end = s.start + s.n * s.per;
            const done = s.start + s.done * s.per;
            return (
              <g key={s.name + i}>
                <rect x={X(s.start)} y={y} width={Math.max(2, X(end) - X(s.start))} height={12} fill="currentColor" fillOpacity={0.22} rx={1} />
                <rect x={X(s.start)} y={y} width={Math.max(0, X(done) - X(s.start))} height={12} fill="currentColor" fillOpacity={0.85} rx={1} />
                <text x={X(end) + 5} y={y + 10} fillOpacity={0.7} {...font}>
                  {s.name}
                </text>
              </g>
            );
          })}
          {now && <line x1={X(now)} y1={0} x2={X(now)} y2={H - 14} style={{ stroke: "var(--red)" }} strokeWidth={2} />}
        </svg>
      }
      stats={
        stats ?? [
          ["Sàn", rows.length],
          ["Trận", rows.reduce((n, s) => n + s.n, 0)],
          ["Đã/đang đấu", rows.reduce((n, s) => n + s.done, 0)],
        ]
      }
      caption={caption ?? `Dòng thời gian ngày ${day} — phần đậm là trận đã/đang đấu, vạch đỏ 09:30`}
    />
  );
}
