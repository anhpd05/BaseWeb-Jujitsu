import { SignatureBand } from "@/components/ui";

/** "Chiếu tatami" signature band: one square per category. */
export function CategoryTiles({ tiles, stats, caption }: {
  tiles: { color: string; title: string; label: string | number }[];
  stats: [string, number][];
  caption: string;
}) {
  return (
    <SignatureBand
      kind="tiles"
      visual={
        <div className="tiles">
          {tiles.map((t, i) => (
            <i key={i} style={{ background: t.color }} title={t.title}>
              {t.label ? <span>{t.label}</span> : null}
            </i>
          ))}
        </div>
      }
      stats={stats}
      caption={caption}
    />
  );
}
