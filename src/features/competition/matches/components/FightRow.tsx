import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { MatchDTO } from "@/api/competition/matches";

/** "66kg" from "Ne-Waza Nam 66kg O18" (or the category name when there is no weight). */
export const kgOf = (name: string) => name.match(/(\d+)\s*kg/i)?.[0].replace(/\s/g, "") ?? name;

/** Big middle score of a fight card: "4–2", "SUB" for submissions, "VS" before the fight. */
export function fightScore(m: MatchDTO) {
  if (m.status === "SCHEDULED" || m.status === "BYE") return "VS";
  if (m.status === "FINISHED" && m.resultType === "SUBMISSION") return "SUB";
  return `${m.scoreRed}–${m.scoreBlue}`;
}

/** One fight as a scoreboard row (VIMMA "Thẻ đấu"): mat · red corner | score | blue corner · state. */
export function FightRow({ m, onClick, extra }: { m: MatchDTO; onClick?: () => void; extra?: ReactNode }) {
  const live = m.status === "FIGHTING";
  const done = m.status === "FINISHED";
  const redWin = done && m.winCorner === "RED";
  const blueWin = done && m.winCorner === "BLUE";
  return (
    <div className={cn("fight", live && "live", onClick && "is-link", extra != null && "x")} onClick={onClick} role={onClick ? "button" : undefined}>
      <span className="fmat">
        {m.slotName ?? "—"}
        {m.bout && <small>#{m.bout}</small>}
      </span>
      <div className={cn("fside r", blueWin && "lose")}>
        <div className="fnm">
          <b title={m.red.name}>{m.red.known ? m.red.name : <i>{m.red.name || "Chờ xác định"}</i>}</b>
          {redWin && <span className="fwin">Thắng</span>}
        </div>
        <small>{m.red.unitShort}</small>
      </div>
      <div className="fsc">
        <b>{fightScore(m)}</b>
        <small>
          {m.roundLabel} · {kgOf(m.categoryName)}
        </small>
      </div>
      <div className={cn("fside b", redWin && "lose")}>
        <div className="fnm">
          <b title={m.blue.name}>{m.blue.known ? m.blue.name : <i>{m.blue.name || "Chờ xác định"}</i>}</b>
          {blueWin && <span className="fwin">Thắng</span>}
        </div>
        <small>{m.blue.unitShort}</small>
      </div>
      <span className={cn("fst", live && "on", done && "done")}>
        {live && <i />}
        {done ? m.winMethod || m.winText || "Xong" : m.time ?? "—"}
      </span>
      {extra != null && (
        <div className="fx" onClick={(e) => e.stopPropagation()}>
          {extra}
        </div>
      )}
    </div>
  );
}
