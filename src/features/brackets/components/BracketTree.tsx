"use client";

import { Badge, Icon } from "@/components/ui";
import { Corner, MATCH_STATUS, scoreLabel, type MatchDTO, type Side } from "@/features/matches";
import { cn } from "@/lib/cn";
import type { BracketDTO } from "../api";

/** Signature band glyph: a small bracket whose first `done` columns are drawn solid. */
export function BracketGlyph({ n, done }: { n: number; done: number }) {
  const W = 230;
  const H = 96;
  const cols = Math.max(1, Math.round(Math.log2(n || 8)));
  const colW = W / (cols + 1);
  const lines = [];
  for (let c = 0; c <= cols; c++) {
    const k = 2 ** (cols - c);
    const opacity = c < done ? 1 : 0.45;
    for (let i = 0; i < k; i++) {
      const y = ((i + 0.5) * H) / k;
      const x = c * colW;
      lines.push(<line key={`${c}-${i}`} x1={x + 4} y1={y} x2={x + colW - 4} y2={y} stroke={c === cols ? "#D3381C" : "currentColor"} strokeWidth={c === cols ? 3 : 1.5} strokeOpacity={opacity} />);
      if (c < cols && i % 2 === 0)
        lines.push(<line key={`v${c}-${i}`} x1={x + colW - 4} y1={y} x2={x + colW - 4} y2={((i + 1.5) * H) / k} stroke="currentColor" strokeWidth={1.5} strokeOpacity={opacity} />);
    }
  }
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="bglyph">
      {lines}
    </svg>
  );
}

function BoxSide({ m, k, mine }: { m: MatchDTO; k: "red" | "blue"; mine?: boolean }) {
  const s: Side = m[k];
  const score = m.status === "SCHEDULED" || m.bye ? "" : k === "red" ? m.scoreRed : m.scoreBlue;
  return (
    <div className={cn("sd", k === "red" ? "r" : "b", s.state, mine && "mine")}>
      <span className="cb" />
      <div className="nm">
        <div>{s.name}</div>
        <small>{s.unit}</small>
      </div>
      {s.state === "win" && !m.bye && <span className="w">W</span>}
      <span style={{ fontFamily: "var(--f-display)", fontSize: 16, fontWeight: 700 }}>{score}</span>
    </div>
  );
}

/** Knockout tree with a champion column. `highlightUnitId` marks a club's athletes (CLB view). */
export function KnockoutTree({ bracket, onMatchClick, highlightUnitId }: { bracket: BracketDTO; onMatchClick?: (m: MatchDTO) => void; highlightUnitId?: number }) {
  const champ = bracket.champion;
  return (
    <div className="tw" style={{ padding: "22px 22px 26px" }}>
      <div className="bk" style={{ gridTemplateColumns: `repeat(${bracket.rounds.length + 1},max-content)` }}>
        {bracket.rounds.map((rd) => (
          <div key={rd.label} className="bk-col">
            <div className="hd">
              {rd.label}
              <small>{rd.matches.filter((m) => !m.bye).length} trận</small>
            </div>
            <div className="bd">
              {rd.matches.map((m) => (
                <div
                  key={m.id}
                  className={cn("bm", m.status === "FIGHTING" && "live")}
                  onClick={() => !m.bye && onMatchClick?.(m)}
                  style={{ cursor: "pointer" }}
                  title="Xem chi tiết trận"
                >
                  <div className="mh2">
                    <span>{m.bye ? "ĐẶC CÁCH" : `TRẬN ${m.bout ? `#${m.bout}` : "· chưa có số"}`}</span>
                    <span className={m.status === "FIGHTING" ? "c-red" : ""}>{m.bye ? "BYE" : MATCH_STATUS[m.status].label}</span>
                  </div>
                  <BoxSide m={m} k="red" mine={!!highlightUnitId && m.red.unitId === highlightUnitId} />
                  <BoxSide m={m} k="blue" />
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="bk-col" style={{ width: 220 }}>
          <div className="hd">Vô địch</div>
          <div className="bd" style={{ justifyContent: "center" }}>
            <div className={cn("champ", !champ && "wait")}>
              <span style={{ display: "flex", color: "#FFE3A8" }}>
                <Icon name="trophy" />
              </span>
              <div className="n">{champ?.name ?? "Chờ kết quả"}</div>
              <div style={{ fontSize: 12, opacity: 0.85 }}>
                {champ?.unit ?? (bracket.finalFighting ? "Chung kết đang diễn ra" : "Chưa xác nhận người thắng chung kết")}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Round-robin rounds as tables. */
export function RoundRobinRounds({ bracket, onMatchClick }: { bracket: BracketDTO; onMatchClick?: (m: MatchDTO) => void }) {
  return (
    <div className="stack" style={{ padding: 18, gap: 16 }}>
      {bracket.rounds.map((rd) => (
        <div key={rd.label} className="stack" style={{ gap: 8 }}>
          <div className="h3" style={{ borderBottom: "2px solid var(--ink)", paddingBottom: 6 }}>
            {rd.label}
          </div>
          <div className="tw">
            <table className="tbl" style={{ minWidth: 720 }}>
              <tbody>
                {rd.matches.map((m) => (
                  <tr key={m.id} className="hov clk" onClick={() => onMatchClick?.(m)}>
                    <td className="nw" style={{ width: 90, fontWeight: 700 }}>
                      {m.bout ? `#${m.bout}` : "Chưa có số"}
                    </td>
                    <td>
                      <Corner corner="red" side={{ ...m.red, state: "" }} nameStyle={{ fontWeight: m.red.state === "win" ? 700 : 500 }} />
                    </td>
                    <td className="c num" style={{ width: 90 }}>
                      {scoreLabel(m)}
                    </td>
                    <td>
                      <Corner corner="blue" side={{ ...m.blue, state: "" }} nameStyle={{ fontWeight: m.blue.state === "win" ? 700 : 500 }} />
                    </td>
                    <td style={{ fontSize: 12 }}>
                      Thắng: <b>{m.status === "FINISHED" ? (m.winCorner === "RED" ? m.red.name : m.blue.name) : "—"}</b>
                    </td>
                    <td className="r">
                      <Badge tone={MATCH_STATUS[m.status].tone}>{MATCH_STATUS[m.status].label}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}
