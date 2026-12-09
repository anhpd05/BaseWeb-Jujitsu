import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { MatchDTO } from "@/api/competition/matches";
import { dayLabel, resultShort } from "../model";

/** "66kg" from "Ne-Waza Nam 66kg O18" (or the category name when there is no weight). */
export const kgOf = (name: string) => name.match(/(\d+)\s*kg/i)?.[0].replace(/\s/g, "") ?? name;

/** Big middle score of a fight card: "4–2" while fighting, the short result method ("SUB", "QĐ"...) once finished, "VS" before the fight. */
export function fightScore(m: MatchDTO) {
  if (m.status === "SCHEDULED" || m.status === "BYE") return "VS";
  if (m.status === "FINISHED") return resultShort(m.resultType) ?? "—";
  return `${m.scoreRed}–${m.scoreBlue}`;
}

/**
 * One fight as a scoreboard row (VIMMA "Thẻ đấu"): mat · red corner | score | blue corner · state.
 * With `onClick` the score block is the keyboard-reachable button; a mouse click anywhere on the row also opens it.
 * `showDay` adds the match day under the state (for lists that mix several days).
 */
export function FightRow({ m, onClick, extra, showDay }: { m: MatchDTO; onClick?: () => void; extra?: ReactNode; showDay?: boolean }) {
  const live = m.status === "FIGHTING";
  const done = m.status === "FINISHED";
  const redWin = done && m.winCorner === "RED";
  const blueWin = done && m.winCorner === "BLUE";
  const score = (
    <>
      <b>{fightScore(m)}</b>
      <small>
        {m.roundLabel} · {kgOf(m.categoryName)}
      </small>
    </>
  );
  const state = (
    <>
      {live && <i />}
      {live ? (showDay ? "Đang đấu" : <><span className="sr-only">Đang đấu, </span>{m.time ?? "—"}</>) : done ? m.winMethod || m.winText || "Xong" : m.time ?? "—"}
    </>
  );
  return (
    <div className={cn("fight", live && "live", onClick && "is-link", extra != null && "x")} onClick={onClick}>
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
      {onClick ? (
        <button
          type="button"
          className="fsc"
          aria-label={`Chi tiết trận ${m.bout ? `#${m.bout}` : m.roundLabel}: ${m.red.name || "Chờ xác định"} và ${m.blue.name || "Chờ xác định"}`}
        >
          {score}
        </button>
      ) : (
        <div className="fsc">{score}</div>
      )}
      <div className={cn("fside b", redWin && "lose")}>
        <div className="fnm">
          <b title={m.blue.name}>{m.blue.known ? m.blue.name : <i>{m.blue.name || "Chờ xác định"}</i>}</b>
          {blueWin && <span className="fwin">Thắng</span>}
        </div>
        <small>{m.blue.unitShort}</small>
      </div>
      <span className={cn("fst", live && "on", done && "done", showDay && "is-day")}>
        {showDay ? (
          <>
            <span className="fst-m">{state}</span>
            <small>{live && m.time ? `${m.time} · ${dayLabel(m)}` : dayLabel(m)}</small>
          </>
        ) : (
          state
        )}
      </span>
      {extra != null && (
        <div className="fx" onClick={(e) => e.stopPropagation()}>
          {extra}
        </div>
      )}
    </div>
  );
}
