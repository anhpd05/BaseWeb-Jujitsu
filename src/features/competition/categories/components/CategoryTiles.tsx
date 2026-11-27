import { SignatureBand, type Stat } from "@/components/ui";

/** "Chiếu tatami" signature band: one square per category. */
export function CategoryTiles({ tiles, stats, caption }: {
  /** ink: màu chữ nhãn khi nền ô không hợp với --on-inv mặc định (vd. nền --redSolid cần chữ trắng). */
  tiles: { color: string; ink?: string; title: string; label: string | number }[];
  stats: Stat[];
  caption: string;
}) {
  return (
    <SignatureBand
      kind="tiles"
      visual={
        <div className="tiles-wrap">
          <span className="lbl">Chiếu tatami</span>
          <div className="tiles">
          {tiles.map((t, i) => (
            <i key={i} style={{ background: t.color }} title={t.title}>
              {t.label ? <span style={t.ink ? { color: t.ink } : undefined}>{t.label}</span> : null}
            </i>
          ))}
          </div>
        </div>
      }
      stats={stats}
      caption={caption}
    />
  );
}
