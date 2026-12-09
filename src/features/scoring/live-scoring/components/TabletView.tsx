"use client";

import { useState } from "react";
import { Badge } from "@/components/ui";
import { clockControls } from "../clock-controls";
import { useLiveCore, useVenueSocket } from "../hooks";
import { medicalUsed, mmss, STATUS_BADGE, subRemaining } from "../model";
import { useLive } from "../store";
import { DisplayFrame } from "./Displays";
import { ResetAllModal, useOvertime } from "./ScoreSystemModals";

/** Tablet clock control used next to the mat: big buttons for the timer operations. */
export function TabletView() {
  useVenueSocket("desk");
  const c = useLiveCore();
  const { l, now } = c;
  const live = useLive();
  // Hộp Đặt lại toàn trận giữ trận lúc mở; laptop sang trận khác thì hộp tự ẩn
  const [resetFor, setResetFor] = useState<string | null>(null);
  const ot = useOvertime(l.matchId);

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
          <button type="button" className="dsp-btn is-go" onClick={clockControls.start}>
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
          <button type="button" className="dsp-btn" aria-pressed={l.brk.on} onClick={live.toggleBreak}>
            Nghỉ
            {l.brk.on && <small>{mmss(subRemaining(l.brk, now))}</small>}
          </button>
          <button type="button" className="dsp-btn" aria-pressed={l.td.on} onClick={live.toggleTakedown}>
            Takedown
            <small>{l.td.on ? mmss(subRemaining(l.td, now)) : "20 giây"}</small>
          </button>
          <button type="button" className="dsp-btn" disabled={l.otUsed || ot.busy} onClick={ot.start}>
            {l.otUsed ? "Hiệp phụ ✓" : "Hiệp phụ"}
          </button>
        </div>
        <div className="dsp-tb-group" role="group" aria-label="Y tế và đặt lại">
          <button type="button" className="dsp-btn is-red" aria-pressed={l.med.red.on} onClick={() => live.toggleMedical("red")}>
            Y tế Đỏ
            {l.med.red.on && <small>{mmss(medicalUsed(l.med.red, now))}</small>}
          </button>
          <button type="button" className="dsp-btn is-blue" aria-pressed={l.med.blue.on} onClick={() => live.toggleMedical("blue")}>
            Y tế Xanh
            {l.med.blue.on && <small>{mmss(medicalUsed(l.med.blue, now))}</small>}
          </button>
          <button type="button" className="dsp-btn is-warn" onClick={() => setResetFor(l.matchId)}>
            Đặt lại toàn trận
          </button>
        </div>
      </div>
      {ot.modal}
      {resetFor && resetFor === l.matchId && <ResetAllModal matchId={resetFor} onClose={() => setResetFor(null)} />}
    </DisplayFrame>
  );
}
