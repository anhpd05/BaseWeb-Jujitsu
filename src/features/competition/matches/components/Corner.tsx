import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { Side } from "@/api/competition/matches";

/** Corner cell: coloured bar + athlete name + club line. Winner is bold, loser greyed (via `.win`/`.lose`/`.tbd`). */
export function Corner({ corner, side, meta, nameStyle, children }: {
  corner: "red" | "blue";
  side: Side;
  /** Second line; defaults to the club name. */
  meta?: ReactNode;
  nameStyle?: CSSProperties;
  children?: ReactNode;
}) {
  return (
    <div className={cn("cnr", corner, side.state)}>
      <span className="bar" />
      <div>
        <div className="n" style={{ fontWeight: side.state === "win" ? 700 : 500, ...nameStyle }}>
          {side.name}
        </div>
        <div className="m">{meta ?? side.unit}</div>
        {children}
      </div>
    </div>
  );
}
