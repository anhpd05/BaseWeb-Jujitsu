"use client";

import type { KeyboardEvent } from "react";
import { Badge, Icon, Table, Tr } from "@/components/ui";
import { boutLabel, Corner, MATCH_STATUS, scoreLabel, type MatchDTO, type Side } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
import type { BracketDTO } from "@/api/competition/brackets";

function BoxSide({ m, k }: { m: MatchDTO; k: "red" | "blue" }) {
  const s: Side = m[k];
  // Chưa có điểm số (BE trả 0): trận xong thì góc thắng hiện cách thắng (QĐ, KO…) thay cho "0", góc thua để trống.
  const score = m.status === "SCHEDULED" || m.bye ? "" : m.status === "FINISHED" ? (s.state === "win" ? scoreLabel(m) : "") : k === "red" ? m.scoreRed : m.scoreBlue;
  return (
    <div className={cn("sd", k === "red" ? "r" : "b", s.state)}>
      <span className="cb" />
      <div className="nm">
        <div>{s.name}</div>
        <small>{s.unit}</small>
      </div>
      {s.state === "win" && !m.bye && <span className="w">W</span>}
      <span className="sc">{score}</span>
    </div>
  );
}

/** Cây đấu loại trực tiếp và ô vô địch, cho mở chi tiết trận nếu có hàm xử lý. */
export function KnockoutTree({ bracket, onMatchClick }: { bracket: BracketDTO; onMatchClick?: (m: MatchDTO) => void }) {
  const champ = bracket.champion;
  const open = (e: KeyboardEvent, m: MatchDTO) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onMatchClick?.(m);
  };
  // Chỉ vẽ đường nối khi mỗi vòng có đúng một nửa số trận của vòng trước (cây đủ cặp).
  const linked = bracket.rounds.every((rd, i) => i === 0 || rd.matches.length * 2 === bracket.rounds[i - 1].matches.length);
  return (
    <div className="tw bk-wrap">
      <div className={cn("bk dr-tree", linked && "is-linked")}>
        {bracket.rounds.map((rd, ri) => (
          <div key={rd.label} className="bk-col">
            <div className="hd">
              {rd.label}
              <small>{rd.matches.filter((m) => !m.bye).length} trận</small>
            </div>
            <div className="bd">
              {rd.matches.map((m, mi) => {
                const slot = ri === bracket.rounds.length - 1 ? "is-end" : mi % 2 ? "is-down" : "is-up";
                const click = onMatchClick && !m.bye;
                return (
                  <div key={m.id} className={cn("bk-slot", slot)}>
                  <div
                    className={cn("bm", m.bye && "is-bye", m.status === "FIGHTING" && "live", click && "is-click")}
                    {...(click && {
                      role: "button",
                      tabIndex: 0,
                      title: "Xem chi tiết trận",
                      "aria-label": `Xem chi tiết trận ${boutLabel(m, "chưa có số")}: ${m.red.name} gặp ${m.blue.name}`,
                      onClick: () => onMatchClick?.(m),
                      onKeyDown: (e: KeyboardEvent) => open(e, m),
                    })}
                  >
                    <div className="mh2">
                      <span>{m.bye ? "Đặc cách" : `Trận ${m.bout ? `#${m.bout}` : "· chưa có số"}`}</span>
                      <span className={m.status === "FIGHTING" ? "c-red" : ""}>{m.bye ? "Miễn đấu" : MATCH_STATUS[m.status].label}</span>
                    </div>
                    <BoxSide m={m} k="red" />
                    <BoxSide m={m} k="blue" />
                  </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <div className="bk-col is-champ">
          <div className="hd">Vô địch</div>
          <div className="bd">
            <div className="bk-slot">
              <div className={cn("champ", !champ && "wait")}>
                <span className="trophy">
                  <Icon name="trophy" />
                </span>
                <div className="n">{champ?.name ?? "Chờ kết quả"}</div>
                <div className="u">{champ?.unit ?? (bracket.finalFighting ? "Chung kết đang diễn ra" : "Chưa xác nhận người thắng chung kết")}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Các vòng đấu vòng tròn; mỗi hàng mở được chi tiết trận khi có hàm xử lý. */
export function RoundRobinRounds({ bracket, onMatchClick }: { bracket: BracketDTO; onMatchClick?: (m: MatchDTO) => void }) {
  return (
    <div className="stack bk-rr">
      {bracket.rounds.map((rd) => (
        <div key={rd.label} className="stack bk-rr-round">
          <h3 className="h3 bk-rr-h">{rd.label}</h3>
          <Table className="bk-rr-tbl" minWidth={776}>
              <thead className="sr-only">
                <tr>
                  <th className="stt" scope="col">STT</th>
                  <th>Trận</th>
                  <th>Góc đỏ</th>
                  <th>Tỷ số</th>
                  <th>Góc xanh</th>
                  <th>Người thắng</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {rd.matches.map((m, i) => (
                  <Tr key={m.id} hover onActivate={onMatchClick ? () => onMatchClick(m) : undefined}>
                    <td className="stt">{i + 1}</td>
                    <td className="nw bk-rr-bout">{boutLabel(m, "Chưa có số")}</td>
                    <td>
                      <Corner corner="red" side={{ ...m.red, state: "" }} nameStyle={{ fontWeight: m.red.state === "win" ? 700 : 500 }} />
                    </td>
                    <td className="c num bk-rr-score">{scoreLabel(m)}</td>
                    <td>
                      <Corner corner="blue" side={{ ...m.blue, state: "" }} nameStyle={{ fontWeight: m.blue.state === "win" ? 700 : 500 }} />
                    </td>
                    <td className="bk-win">
                      Thắng: <b>{m.status === "FINISHED" ? (m.winCorner === "RED" ? m.red.name : m.blue.name) : "—"}</b>
                    </td>
                    <td className="r">
                      <Badge tone={MATCH_STATUS[m.status].tone}>{MATCH_STATUS[m.status].label}</Badge>
                    </td>
                  </Tr>
                ))}
              </tbody>
          </Table>
        </div>
      ))}
    </div>
  );
}
