"use client";

import { Badge } from "@/components/ui";
import type { BadgeTone } from "@/components/ui";
import { useLiveCore } from "../hooks";
import { STATUS_BADGE, technical, winningPoints, type ScoreState } from "../model";

const STATE: Record<ScoreState, { label: string; tone: BadgeTone }> = {
  scoring: { label: "Đang chấm", tone: "blue" },
  sent: { label: "Đã gửi", tone: "pending" },
  approved: { label: "Đã duyệt", tone: "ok" },
  skipped: { label: "Bỏ qua", tone: "neutral" },
};

/** HJ-03 · Giám sát: read-only realtime view of every judge's counters for the current round. */
export function HeadJudgeView() {
  const c = useLiveCore();
  const { l } = c;
  if (!c.match) return null;
  const R = l.rounds[l.ot ? "OT" : l.round] ?? {};

  return (
    <>
      <div className="ops-head">
        <div>
          <h1 className="eyebrow" style={{ margin: 0 }}>
            {`Giám sát trọng tài chính · ${c.roundLabel} · Trận ${c.bout}`}
          </h1>
          <div className="h2" style={{ fontSize: 26 }}>
            {c.category}
          </div>
        </div>
        <div className="row">
          <Badge tone={STATUS_BADGE[l.status]}>{`${c.clock} · ${c.statusLabel}`}</Badge>
          <span className="fhelp">Chỉ đọc realtime — duyệt/chỉnh điểm ở Round End</span>
        </div>
      </div>
      <div className="vsbar big">
        <div className="r">
          <span>ĐỎ</span>
          <b>{c.red.name}</b>
          <small>{c.red.unit}</small>
        </div>
        <div className="b">
          <span>XANH</span>
          <b>{c.blue.name}</b>
          <small>{c.blue.unit}</small>
        </div>
      </div>
      <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))" }}>
        {l.judges.map((j) => {
          const x = R[j.pos];
          const w = x ? winningPoints(x.red, x.blue) : null;
          const st = x ? STATE[x.state] : { label: "Chưa có điểm", tone: "outline" as const };
          const rows = x
            ? ([
                ["Out of bound", x.red.oob, x.blue.oob],
                ["Minus", x.red.minus, x.blue.minus],
                ["+2", x.red.plus2, x.blue.plus2],
                ["Takedown", x.red.td, x.blue.td],
                ["Striking", x.red.str, x.blue.str],
              ] as const)
            : [];
          return (
            <div key={j.pos} className="card jcard">
              <div className="card-h">
                <div className="row">
                  <b style={{ fontFamily: "var(--f-display)", fontSize: 19.2, fontWeight: 700 }}>{j.pos}</b>
                  <span style={{ fontSize: 12.5 }}>{j.name || "—"}</span>
                </div>
                <Badge tone={j.online ? "ok" : "neutral"}>{j.online ? "Online" : "Offline"}</Badge>
              </div>
              {!x && (
                <div className="empty" style={{ padding: 18 }}>
                  {j.online ? "Chưa gửi điểm" : "Không có giám định"}
                </div>
              )}
              {x && w && (
                <div className="card-b stack" style={{ gap: 6, fontSize: 12 }}>
                  <Badge tone={st.tone} style={{ alignSelf: "flex-start" }}>
                    {st.label}
                  </Badge>
                  <div className="jtbl">
                    <span />
                    <b className="c-red">Đỏ</b>
                    <b className="c-blue">Xanh</b>
                    {rows.map(([label, r, b]) => (
                      <span key={label} style={{ display: "contents" }}>
                        <span>{label}</span>
                        <i>{r}</i>
                        <i>{b}</i>
                      </span>
                    ))}
                    <span>
                      <b>Technical</b>
                    </span>
                    <i>
                      <b>{technical(x.red)}</b>
                    </i>
                    <i>
                      <b>{technical(x.blue)}</b>
                    </i>
                    <span>
                      <b>Winning</b>
                    </span>
                    <i className="big">{w.red}</i>
                    <i className="big">{w.blue}</i>
                    <span>Finish</span>
                    <i>{x.red.fin}</i>
                    <i>{x.blue.fin}</i>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
