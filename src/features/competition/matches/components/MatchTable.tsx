import type { KeyboardEvent, ReactNode } from "react";
import { Badge } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { MatchDTO, Side } from "@/api/competition/matches";
import { MATCH_STATUS, dayLabel, resultShort } from "../model";

const HEADERS = ["STT", "Trận", "Sàn · Buổi", "Nội dung", "Vận động viên", "Đơn vị", "Kết quả", "Thời gian", "Thao tác"];

/** "Sàn 1 - Buổi Chiều" → ["Sàn 1", "Buổi Chiều"]: the mat on top, the session below, so the column never wraps mid-word. */
const slotParts = (name: string | null) => {
  if (!name) return ["—", ""];
  const i = name.indexOf(" - ");
  return i < 0 ? [name, ""] : [name.slice(0, i), name.slice(i + 3)];
};

function Result({ m }: { m: MatchDTO }) {
  if (m.status === "FIGHTING") return <b className="mtb-big is-live">{`${m.scoreRed}:${m.scoreBlue}`}</b>;
  if (m.status !== "FINISHED") return <span className="mtb-none">—</span>;
  const desc = m.winMethod || m.winText;
  return (
    <>
      <b className="mtb-big">{resultShort(m.resultType) ?? "Xong"}</b>
      {desc && (
        <small className="mtb-desc" title={desc}>
          {desc}
        </small>
      )}
    </>
  );
}

/** Name + unit cells of one corner; the winner gets the "Thắng" tag, the loser is dimmed. */
function CornerCells({ corner, side, win, lose }: { corner: "red" | "blue"; side: Side; win: boolean; lose: boolean }) {
  const dim = lose && "is-lose";
  return (
    <>
      <td className={cn("mtb-name", `is-corner-${corner}`, dim)}>
        <span className="sr-only">{corner === "red" ? "Góc đỏ: " : "Góc xanh: "}</span>
        {side.known ? <b title={side.name}>{side.name}</b> : <i>{side.name || "Chờ xác định"}</i>}
        {win && <span className="fwin">Thắng</span>}
      </td>
      <td className={cn("mtb-unit", `is-corner-${corner}`, dim)} title={side.unit}>
        {side.unitShort || "—"}
      </td>
    </>
  );
}

/** DOM id of a match row, so the screen can scroll to it. */
export const matchRowId = (id: string) => `mtb-${id}`;

/**
 * Match list as an MMA-style table: one `<tbody>` per match, red corner on the first row, blue on the second, the
 * shared cells span both. Below 960px of panel width (container query in matches.css) each match becomes a card.
 * `start` is the STT of the first row, so numbering continues across pages.
 */
export function MatchTable({ rows, start, onOpen, actions }: { rows: MatchDTO[]; start: number; onOpen: (m: MatchDTO) => void; actions: (m: MatchDTO) => ReactNode }) {
  return (
    <div className="mtb-wrap">
      <table className="mtb">
        <thead>
          <tr>
            {HEADERS.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        {rows.map((m, i) => {
          const live = m.status === "FIGHTING";
          const done = m.status === "FINISHED";
          const [mat, session] = slotParts(m.slotName);
          const st = MATCH_STATUS[m.status];
          return (
            <tbody
              key={m.id}
              id={matchRowId(m.id)}
              className={cn("mtb-m", live && "is-on")}
              tabIndex={0}
              onClick={() => onOpen(m)}
              onKeyDown={(e: KeyboardEvent<HTMLTableSectionElement>) => {
                if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
                e.preventDefault();
                onOpen(m);
              }}
            >
              <tr>
                <td rowSpan={2} className="mtb-stt">
                  {start + i}
                </td>
                <td rowSpan={2} className="mtb-bout">
                  {m.bout ? `#${m.bout}` : <span className="mtb-none">Chưa có số</span>}
                </td>
                <td rowSpan={2} className="mtb-slot">
                  <b>{mat}</b>
                  {session && <small>{session}</small>}
                </td>
                <td rowSpan={2} className="mtb-cat">
                  <b>{m.roundLabel}</b>
                  <small title={m.categoryName}>{m.categoryName}</small>
                </td>
                <CornerCells corner="red" side={m.red} win={done && m.winCorner === "RED"} lose={done && m.winCorner === "BLUE"} />
                <td rowSpan={2} className="mtb-res">
                  <Result m={m} />
                </td>
                <td rowSpan={2} className="mtb-time">
                  <b>{m.time ?? "—"}</b>
                  <small>{dayLabel(m)}</small>
                  <Badge tone={st.tone}>{st.label}</Badge>
                </td>
                <td rowSpan={2} className="mtb-act">
                  <div onClick={(e) => e.stopPropagation()}>{actions(m)}</div>
                </td>
              </tr>
              <tr>
                <CornerCells corner="blue" side={m.blue} win={done && m.winCorner === "BLUE"} lose={done && m.winCorner === "RED"} />
              </tr>
            </tbody>
          );
        })}
      </table>
    </div>
  );
}
