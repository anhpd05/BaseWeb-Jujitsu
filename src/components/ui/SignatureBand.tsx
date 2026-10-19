import type { ReactNode } from "react";

// The dark "signature band" each screen carries under its title: a small visual, a few stats and a caption.

export function SignatureBand({ kind, visual, stats, caption }: {
  /** Visual variant (belt, stamp, tiles…), drives sizing in CSS. */
  kind: string;
  visual: ReactNode;
  stats: [label: string, value: ReactNode][];
  caption?: ReactNode;
}) {
  return (
    <div className={`sigband sig-${kind}`}>
      <div className="sigvis">{visual}</div>
      <div className="sigstats">
        {stats.map(([label, value]) => (
          <div key={label} className="st">
            <b>{value}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>
      {caption && <div className="sigcap">{caption}</div>}
    </div>
  );
}

/** "Obi" belt: proportional coloured segments with a knot at the end. */
export function Belt({ segments }: { segments: { weight: number; color: string; title: string; label?: string }[] }) {
  const segs = segments.length ? segments : [{ weight: 1, color: "rgba(255,255,255,.12)", title: "Chưa có dữ liệu" }];
  return (
    <div className="obi">
      <div className="obi-body">
        {segs.map((s, i) => (
          <i key={i} style={{ flex: s.weight, background: s.color }} title={s.title}>
            <span>{"label" in s ? s.label : ""}</span>
          </i>
        ))}
      </div>
      <div className="obi-tab">
        {[0, 1, 2, 3].map((i) => (
          <b key={i} />
        ))}
      </div>
    </div>
  );
}

/** Hanko stamp: big number + caption, optional faded second stamp. */
export function Stamp({ value, label, ghost, ghostLabel }: { value: ReactNode; label: string; ghost?: ReactNode; ghostLabel?: string }) {
  return (
    <div className="hanko-wrap">
      <div className="hanko">
        <b>{value}</b>
        <span>{label}</span>
      </div>
      {ghost ? (
        <div className="hanko ghost">
          <b>{ghost}</b>
          <span>{ghostLabel}</span>
        </div>
      ) : null}
    </div>
  );
}
