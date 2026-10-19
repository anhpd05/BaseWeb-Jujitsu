"use client";

import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui";
import { technical, useLive, useLiveCore, winningPoints, type Corner } from "@/features/live-scoring";
import { cn } from "@/lib/cn";

type Counter = "oob" | "minus" | "plus2" | "td" | "str";

const ROWS_TTTC: [Counter, string][] = [
  ["oob", "Out of boundary"],
  ["minus", "Minus point (−1)"],
  ["plus2", "Plus two points (+2)"],
  ["td", "Takedown (+1)"],
  ["str", "Striking (+1)"],
];
const ROWS_PRO: [Counter, string][] = [
  ["minus", "Penalty (−1)"],
  ["td", "Takedown (+1)"],
  ["str", "Striking (+1)"],
];

const CONN = {
  online: { label: "Đã kết nối", cls: "b-ok" },
  reconnecting: { label: "Đang kết nối lại…", cls: "b-pend" },
  offline: { label: "Mất kết nối", cls: "b-red" },
} as const;

const SEND_LABEL = { active: "SEND", sending: "Đang gửi…", submitted: "SUBMITTED", error: "Gửi lại" } as const;

/** GĐ-02 · Bảng chấm: one judge's tablet. Counters per corner, finish marks, SEND locks the round. */
export function JudgeBoardView() {
  const router = useRouter();
  const c = useLiveCore();
  const live = useLive();
  const J = live.judge;
  const ro = J.state === "submitted" || J.state === "sending";
  const pro = J.variant === "PRO";
  const w = winningPoints(J.red, J.blue);
  const conn = CONN[J.conn];

  const column = (k: Corner) => {
    const s = J[k];
    const who = k === "red" ? c.red : c.blue;
    return (
      <div className={`jcol ${k === "red" ? "r" : "b"}`}>
        <div className="jname">
          <span className="cn">{k === "red" ? "ĐỎ" : "XANH"}</span>
          <b>{who.name}</b>
          <small>{who.unit}</small>
        </div>
        {(pro ? ROWS_PRO : ROWS_TTTC).map(([key, label]) => (
          <div key={key} className="jctr">
            <span className="jl">{label}</span>
            <button type="button" className="jb-btn" onClick={() => live.bump(k, key, -1)}>
              −
            </button>
            <b className="jv">{s[key]}</b>
            <button type="button" className="jb-btn add" onClick={() => live.bump(k, key, 1)}>
              +
            </button>
          </div>
        ))}
        <div className="jfins">
          {(["KO", "TKO", "SUB"] as const).map((f) => (
            <button key={f} type="button" className={cn("jfin", s.fin === f && "on")} onClick={() => live.setFinish(k, f)}>
              {f}
            </button>
          ))}
        </div>
        <div className="jsum">
          <div>
            <span>Technical</span>
            <b>{technical(s)}</b>
          </div>
          <div className="w">
            <span>Winning</span>
            <b>{pro ? J.proWin[k] : w[k]}</b>
            {pro && (
              <span className="row" style={{ gap: 4 }}>
                <button type="button" className="jb-btn sm" onClick={() => live.setProWin(k, -1)}>
                  −
                </button>
                <button type="button" className="jb-btn sm add" onClick={() => live.setProWin(k, 1)}>
                  +
                </button>
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fs">
      <div className="fs-judge">
        <div className="jb-head">
          <div className="row">
            <b className="jpos">{J.pos}</b>
            <div>
              <div style={{ fontSize: 12, color: "var(--faint)" }}>{`${c.bout} · ${c.roundLabel}`}</div>
              <b>{c.category}</b>
            </div>
          </div>
          <div className="row">
            <div className="seg dark" style={{ minWidth: 220 }}>
              {(["TTTC", "PRO"] as const).map((v) => (
                <button key={v} type="button" className={cn(J.variant === v && "on")} onClick={() => live.patch((x) => ({ judge: { ...x.judge, variant: v } }))}>
                  {v === "TTTC" ? "Bản TTTC" : "Bản PRO"}
                </button>
              ))}
            </div>
            <button type="button" className={`badge ${conn.cls}`} style={{ border: 0, cursor: "pointer" }} title="Bấm để mô phỏng mất/khôi phục kết nối" onClick={live.cycleConnection}>
              {conn.label}
            </button>
            <button type="button" className="btn ghost sm" style={{ color: "var(--paper)", borderColor: "rgba(255,255,255,.3)", background: "transparent" }} onClick={() => router.push("/judge/pairing")}>
              Thoát
            </button>
          </div>
        </div>
        {ro && (
          <div className="jb-lock">
            <Icon name="lockSm" />
            {" Đã gửi — điểm khóa, chỉ xem. "}
            <button type="button" className="link" style={{ color: "#FFD9CF" }} onClick={live.newRound}>
              Mô phỏng sang hiệp mới
            </button>
          </div>
        )}
        <div className="jb-cols">
          {column("blue")}
          {column("red")}
        </div>
        <div className="jb-foot">
          <span>Technical = 2 × (+2) + takedown + striking · Winning dẫn xuất (minh họa — công thức chuẩn ở src/utils/scoring.ts, chưa chốt luật Jujitsu)</span>
          <button type="button" className={`jb-send ${J.state}`} onClick={live.sendScores}>
            {SEND_LABEL[J.state]}
          </button>
        </div>
      </div>
    </div>
  );
}
