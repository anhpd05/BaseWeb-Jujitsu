import type { ReactNode } from "react";
import type { MatchDTO } from "@/features/competition/matches";
import { cn } from "@/lib/cn";

/** One match in a mat's queue: planned time + bout number, the two corners, who won, and the right-hand `actions`. */
export function QueueItem({ m, time, fullUnit, actions }: {
  m: MatchDTO;
  time: string;
  /** Show the full club name instead of the short one. */
  fullUnit?: boolean;
  actions: ReactNode;
}) {
  return (
    <div className={cn("qi", m.status === "FIGHTING" && "live", m.status === "FINISHED" && "done")}>
      <div className="tm">
        {time}
        <small>{m.bout ? `#${m.bout}` : "chưa số"}</small>
      </div>
      <div className="pr">
        <div className="c">
          {m.roundLabel} · {m.categoryName}
        </div>
        {(["red", "blue"] as const).map((k) => (
          <div key={k} className={cn("p", m[k].state)}>
            <i className={`dot ${k === "red" ? "r" : "b"}`} />
            {m[k].name}{" "}
            <span className="qi-sub">
              {m[k].year} {fullUnit ? m[k].unit : m[k].unitShort}
            </span>
          </div>
        ))}
        {m.status === "FINISHED" && (
          <div className="qi-win">
            {m.winCorner === "DRAW" ? "Hòa" : `${m.winCorner === "RED" ? "Đỏ" : "Xanh"} thắng`}
            {m.resultText ? ` · ${m.resultText}` : ""}
          </div>
        )}
        {(!m.red.known || !m.blue.known) && <span className="wchip grey">Chưa đủ góc</span>}
      </div>
      <div className="qi-side">{actions}</div>
    </div>
  );
}
