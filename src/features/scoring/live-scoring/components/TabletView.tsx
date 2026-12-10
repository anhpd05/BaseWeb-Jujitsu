"use client";

import { useState } from "react";
import { Badge } from "@/components/ui";
import { clockControls, medical } from "../clock-controls";
import { useLiveCore, useVenueSocket } from "../hooks";
import { medicalRemaining, STATUS_BADGE, type Corner } from "../model";
import { useTimerCues } from "../sounds";
import { DisplayFrame } from "./Displays";
import { ResetAllModal, useOvertime } from "./ScoreSystemModals";
import { useSubClockDialogs } from "./SubClockDialogs";

/** Tablet clock control used next to the mat: big buttons for the timer operations. */
export function TabletView() {
  useVenueSocket("desk");
  const c = useLiveCore();
  const { l, now } = c;
  // Hộp Đặt lại toàn trận giữ trận lúc mở; laptop sang trận khác thì hộp tự ẩn
  const [resetFor, setResetFor] = useState<string | null>(null);
  const ot = useOvertime(l.matchId);
  const subClocks = useSubClockDialogs(l, now);
  useTimerCues(l, now);
  const running = l.status === "RUNNING";
  const left = (k: Corner | "both") => Math.ceil(medicalRemaining(l.med[k], now));

  // Y tế một góc: `+` `-` (±1 giây quỹ), số giây còn lại, nút ▶/⏸ lớn như Tablet MMA
  const medicalSide = (k: Corner) => {
    const on = l.med[k].on;
    return (
      <div className={`dsp-tb-med is-${k}`}>
        <div className="dsp-tb-adj">
          <button type="button" className="dsp-btn" disabled={!!l.ended} aria-label={`Thêm 1 giây y tế góc ${k === "red" ? "đỏ" : "xanh"}`} onClick={() => medical.adjust(k, 1)}>
            +
          </button>
          <button type="button" className="dsp-btn" disabled={!!l.ended} aria-label={`Bớt 1 giây y tế góc ${k === "red" ? "đỏ" : "xanh"}`} onClick={() => medical.adjust(k, -1)}>
            -
          </button>
        </div>
        <b className="dsp-tb-sec" aria-label={`Còn ${left(k)} giây`}>
          {left(k)}
        </b>
        <button
          type="button"
          className={`dsp-btn is-${k}`}
          aria-pressed={on}
          disabled={!!l.ended}
          aria-label={`${on ? "Dừng" : "Chạy"} y tế góc ${k === "red" ? "đỏ" : "xanh"}`}
          onClick={() => (on ? medical.stop(k) : medical.start(k))}
        >
          {on ? "⏸" : "▶"}
        </button>
      </div>
    );
  };

  return (
    <DisplayFrame title="Tablet đồng hồ" c={c} tone="ground" aside={<Badge tone={STATUS_BADGE[l.status]}>{c.statusLabel}</Badge>}>
      <div className="dsp-tb">
        <div className="dsp-tb-corners">
          <section className="dsp-tb-corner is-red" aria-label="Góc Đỏ">
            <span className="dsp-tag">Đỏ</span>
            <b>{c.red.name}</b>
          </section>
          <section className="dsp-tb-corner is-blue" aria-label="Góc Xanh">
            <span className="dsp-tag">Xanh</span>
            <b>{c.blue.name}</b>
          </section>
        </div>
        <div className="dsp-tb-time">
          <div className={`dsp-tb-clock${c.low ? " is-low" : ""}`}>{c.clock}</div>
          <div className="dsp-round">{c.roundLabel}</div>
        </div>
        <div className="dsp-tb-group" role="group" aria-label="Đồng hồ">
          <button
            type="button"
            className="dsp-btn is-go"
            disabled={!!l.ended}
            onClick={() => void clockControls.start()}
          >
            Bắt đầu
          </button>
          <button type="button" className="dsp-btn" onClick={clockControls.pause}>
            Tạm dừng
          </button>
          <button type="button" className="dsp-btn" onClick={() => clockControls.adjust(-1)}>{`− ${l.step} giây`}</button>
          <button type="button" className="dsp-btn" onClick={() => clockControls.adjust(1)}>{`+ ${l.step} giây`}</button>
        </div>
        <div className="dsp-tb-group" role="group" aria-label="Thời gian phụ">
          <button type="button" className="dsp-btn" onClick={clockControls.reset}>
            Đặt lại hiệp
          </button>
          {/* Như Tablet MMA: Break khóa khi đồng hồ chính chạy, Takedown khóa khi hiệp đã dừng hẳn */}
          <button type="button" className="dsp-btn" aria-pressed={l.brk.on} disabled={running || !!l.ended} onClick={subClocks.openBreak}>
            Break
          </button>
          <button type="button" className="dsp-btn" aria-pressed={l.td.on} disabled={!!l.ended || l.status === "STOPPED"} onClick={subClocks.openTakedown}>
            ⏰ Takedown Start/Reset
          </button>
          <button type="button" className="dsp-btn" disabled={l.otUsed || ot.busy} onClick={ot.start}>
            {l.otUsed ? "Hiệp phụ ✓" : "Hiệp phụ"}
          </button>
        </div>
        <section className="dsp-tb-medical" aria-label="Medical Time">
          <h2 className="dsp-tb-h">Medical Time</h2>
          <div className="dsp-tb-meds">
            {medicalSide("red")}
            {medicalSide("blue")}
          </div>
          <button type="button" className="dsp-btn" aria-pressed={l.med.both.on} disabled={!!l.ended} onClick={() => (l.med.both.on ? medical.stop("both") : medical.start("both"))}>
            {`${l.med.both.on ? "⏸" : "▶"} BOTH 🏥 ${left("both")}s`}
          </button>
        </section>
        <div className="dsp-tb-group" role="group" aria-label="Đặt lại">
          <button type="button" className="dsp-btn is-warn" onClick={() => setResetFor(l.matchId)}>
            Đặt lại toàn trận
          </button>
        </div>
      </div>
      {ot.modal}
      {subClocks.dialogs}
      {resetFor && resetFor === l.matchId && <ResetAllModal matchId={resetFor} onClose={() => setResetFor(null)} />}
    </DisplayFrame>
  );
}
