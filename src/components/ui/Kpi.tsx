import { cn } from "@/lib/cn";

export type KpiItem = {
  label: string;
  value: number | string;
  /** Rendered small after the value, e.g. " / 83". */
  of?: string;
  sub?: string;
  /** Progress bar fill, 0–100. */
  percent?: number;
  tone?: "amber" | "green" | "red" | "muted" | "blue" | "gold";
  onClick?: () => void;
};

export function KpiStrip({ items }: { items: KpiItem[] }) {
  return (
    <div className="kpis">
      {items.map((k) => {
        const body = (
          <>
            <span className="kl">{k.label}</span>
            <span className={cn("kval", k.tone && `c-${k.tone}`)}>
              {k.value}
              {k.of !== undefined && <small>{k.of}</small>}
            </span>
            {k.percent !== undefined && (
              <span className="bar">
                <i style={{ width: `${k.percent}%` }} />
              </span>
            )}
            {k.sub !== undefined && <span className="ks">{k.sub}</span>}
          </>
        );
        return k.onClick ? (
          <button key={k.label} type="button" className="kpi" onClick={k.onClick}>
            {body}
          </button>
        ) : (
          <div key={k.label} className="kpi">
            {body}
          </div>
        );
      })}
    </div>
  );
}
