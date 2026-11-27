"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useLiveCore } from "../hooks";
import { JUDGE_POSITIONS, winningPoints } from "../model";

/** Full-screen frame of the spectator displays: a floating exit button, back to wherever the operator came from. */
function FullScreen({ title, exit, children }: { title?: string; exit: string; children: ReactNode }) {
  const router = useRouter();
  return (
    <div className="fs">
      {title && <h1 className="sr-only">{title}</h1>}
      {children}
      <button type="button" className="fs-exit" onClick={() => (window.history.length > 1 ? router.back() : router.push("/headjudge/scoreSystem"))}>
        {exit}
      </button>
    </div>
  );
}

/** Display 1: votes per corner, clock and per-judge totals. */
export function Display1() {
  const c = useLiveCore();
  return (
    <FullScreen title="Trình chiếu 1" exit="Thoát trình chiếu">
      <div className="tv tv1">
        <div className="tv-top">
          <span>{c.category}</span>
          <span>{c.roundLabel}</span>
        </div>
        <div className="tv1-main">
          <div className="side b">
            <span className="cn">XANH</span>
            <b>{c.blue.name}</b>
            <small>{`${c.blue.unit} · VN`}</small>
            <div className="votes">
              {c.votes.blue}
              <span>phiếu</span>
            </div>
          </div>
          <div className="mid">
            <div className={`clk ${c.lowCls}`}>{c.clock}</div>
            <div className="jt">
              {JUDGE_POSITIONS.map((j) => (
                <div key={j} className="jr">
                  <i>{c.perJudge[j]?.blue ?? "–"}</i>
                  <span>{j}</span>
                  <i>{c.perJudge[j]?.red ?? "–"}</i>
                </div>
              ))}
            </div>
            <div style={{ fontSize: 14, opacity: 0.6 }}>{`Hòa: ${c.votes.draw} phiếu · gồm hiệp phụ đã duyệt`}</div>
          </div>
          <div className="side r">
            <span className="cn">ĐỎ</span>
            <b>{c.red.name}</b>
            <small>{`${c.red.unit} · VN`}</small>
            <div className="votes">
              {c.votes.red}
              <span>phiếu</span>
            </div>
          </div>
        </div>
      </div>
    </FullScreen>
  );
}

/** Rows R1..Rn × present judges: approved scores of rounds the head judge has ticked "show". */
function roundTable(c: ReturnType<typeof useLiveCore>) {
  const present = c.l.judges.filter((j) => j.online);
  const rounds = Object.keys(c.l.rounds).filter((rn) => rn !== "OT");
  let red = 0;
  let blue = 0;
  const rows = rounds.map((rn) => {
    const R = c.l.rounds[rn];
    return {
      label: `R${rn}`,
      cells: present.map((j) => {
        const x = R[j.pos];
        const w = x && x.state === "approved" && R.display ? winningPoints(x.red, x.blue) : null;
        if (w) {
          red += w.red;
          blue += w.blue;
        }
        return { red: w ? w.red : "·", blue: w ? w.blue : "·" };
      }),
    };
  });
  return { present, rows, red, blue };
}

function ScoreGrid({ c, header }: { c: ReturnType<typeof useLiveCore>; header: ReactNode }) {
  const t = roundTable(c);
  return (
    <div className="tv tv2">
      <div className="tv-top">{header}</div>
      <div className="tv2-grid">
        {(["red", "blue"] as const).map((k) => (
          <div key={k} className={`row2 ${k === "red" ? "r" : "b"}`}>
            <div className="nm">
              <b>{c[k].name}</b>
              <small>{c[k].unit}</small>
            </div>
            {t.rows.map((rw) => (
              <div key={rw.label} className="rcol">
                <span>{rw.label}</span>
                <div className="cells">
                  {rw.cells.map((cell, i) => (
                    <i key={i}>{cell[k]}</i>
                  ))}
                </div>
              </div>
            ))}
            <div className="tot">{t[k]}</div>
          </div>
        ))}
      </div>
      <div className="tv-foot">
        <span>
          {"Giám định có mặt: "}
          {t.present.map((j) => (
            <b key={j.pos}> {j.pos}</b>
          ))}
          {" · chỉ hiệp đã duyệt + xác nhận hiển thị"}
        </span>
        <span>{`TOTAL thường · ${c.l.otUsed ? "OT: chưa có điểm duyệt" : "Không có OT"}`}</span>
      </div>
    </div>
  );
}

/** Display 2: round-by-round approved scores. */
export function Display2() {
  const c = useLiveCore();
  return (
    <FullScreen title="Trình chiếu 2" exit="Thoát trình chiếu">
      <ScoreGrid
        c={c}
        header={
          <>
            <span>{c.category}</span>
            <span className="clk2">{`${c.clock} · ${c.roundLabel}`}</span>
          </>
        }
      />
    </FullScreen>
  );
}

/** Display 3: just the clock. */
export function Display3() {
  const c = useLiveCore();
  return (
    <FullScreen title="Đồng hồ thi đấu" exit="Thoát trình chiếu">
      <div className="tv tv3">
        <div className="tv3-cat">{c.category}</div>
        <div className={`tv3-clock ${c.lowCls}`}>{c.clock}</div>
        <div className="tv3-round">{c.roundLabel}</div>
      </div>
    </FullScreen>
  );
}

/** Score observer: fixed mock table (not wired to real scores in the legacy system either). */
export function Observer() {
  const c = useLiveCore();
  return (
    <FullScreen exit="Thoát">
      <div className="tv tv2">
        <div className="tv-top">
          <h1 style={{ font: "inherit", margin: 0 }}>{`Score observer · ${c.category}`}</h1>
          <span className="clk2">{`${c.clock} · ${c.roundLabel}`}</span>
        </div>
        <div className="obs-mock">ĐIỂM MOCK — bảng R1/R2/TOTAL cố định, chỉ có điểm đỏ, chưa nối dữ liệu thật</div>
        <div className="tv2-grid">
          <div className="row2 r">
            <div className="nm">
              <b>{c.red.name}</b>
              <small>{c.red.unit}</small>
            </div>
            <div className="rcol">
              <span>R1</span>
              <div className="cells">
                <i>10</i>
              </div>
            </div>
            <div className="rcol">
              <span>R2</span>
              <div className="cells">
                <i>9</i>
              </div>
            </div>
            <div className="tot">19</div>
          </div>
          <div className="row2 b">
            <div className="nm">
              <b>{c.blue.name}</b>
              <small>{c.blue.unit}</small>
            </div>
            <div className="rcol">
              <span>R1</span>
              <div className="cells">
                <i>·</i>
              </div>
            </div>
            <div className="rcol">
              <span>R2</span>
              <div className="cells">
                <i>·</i>
              </div>
            </div>
            <div className="tot">·</div>
          </div>
        </div>
      </div>
    </FullScreen>
  );
}
