"use client";

import { useState } from "react";
import { Badge, Icon, IconButton } from "@/components/ui";
import { clockControls, medical } from "../clock-controls";
import { useLiveCore, useVenueSocket } from "../hooks";
import { CORNERS, CORNER_LABEL, CORNER_SHORT, medicalRemaining, STATUS_BADGE, type Corner } from "../model";
import { useTimerCues } from "../sounds";
import { DisplayFrame } from "./Displays";
import { ResetAllModal, useOvertime } from "./ScoreSystemModals";
import { useSubClockDialogs } from "./SubClockDialogs";

/** Điều khiển đồng hồ cạnh sàn bằng các nút lớn dành cho tablet. */
export function TabletView() {
  useVenueSocket("desk");
  const c = useLiveCore();
  const { l, now } = c;
  // Giữ trận lúc mở để không đặt lại nhầm trận mới.
  const [resetFor, setResetFor] = useState<string | null>(null);
  const ot = useOvertime(l.matchId);
  const subClocks = useSubClockDialogs(l, now);
  useTimerCues(l, now);
  const running = l.status === "RUNNING";
  const left = (k: Corner | "both") => Math.ceil(medicalRemaining(l.med[k], now));

  return (
    <DisplayFrame title="Tablet đồng hồ" c={c} tone="ground" aside={<Badge tone={STATUS_BADGE[l.status]}>{c.statusLabel}</Badge>}>
      <div className="dsp-tb">
        <div className="dsp-tb-corners">
          {CORNERS.map((k) => (
            <section key={k} className={`dsp-tb-corner is-${k}`} aria-label={CORNER_LABEL[k]}>
              <span className="dsp-tag">{CORNER_SHORT[k]}</span>
              <b>{c[k].name}</b>
            </section>
          ))}
        </div>
        <div className="dsp-tb-time">
          <div className={`dsp-tb-clock${c.low ? " is-low" : ""}`}>{c.clock}</div>
          <div className="dsp-round">{c.roundLabel}</div>
        </div>
        <div className="dsp-tb-group" role="group" aria-label="Đồng hồ">
          <button type="button" className="kbtn is-go" disabled={!!l.ended} onClick={() => void clockControls.start()}>
            <Icon name="play" /> Bắt đầu
          </button>
          <button type="button" className="kbtn" onClick={clockControls.pause}>
            <Icon name="pause" /> Tạm dừng
          </button>
          <button type="button" className="kbtn" aria-label={`Bớt ${l.step} giây`} onClick={() => clockControls.adjust(-1)}>
            <Icon name="minus" /> {l.step} giây
          </button>
          <button type="button" className="kbtn" aria-label={`Thêm ${l.step} giây`} onClick={() => clockControls.adjust(1)}>
            <Icon name="plus" /> {l.step} giây
          </button>
        </div>
        <div className="dsp-tb-group" role="group" aria-label="Thời gian phụ">
          <button type="button" className="kbtn" onClick={clockControls.reset}>
            <Icon name="refresh" /> Đặt lại hiệp
          </button>
          <button type="button" className="kbtn" aria-pressed={l.brk.on} disabled={running || !!l.ended} onClick={subClocks.openBreak}>
            Nghỉ giữa hiệp
          </button>
          <button type="button" className="kbtn" aria-pressed={l.td.on} disabled={!!l.ended || l.status === "STOPPED"} onClick={subClocks.openTakedown}>
            <Icon name="clock" /> Ném ngã 20 giây
          </button>
          <button type="button" className="kbtn" disabled={l.otUsed || ot.busy} onClick={ot.start}>
            {l.otUsed && <Icon name="check" />} Hiệp phụ
          </button>
        </div>
        <section className="dsp-tb-medical" aria-labelledby="tablet-medical-title">
          <h2 className="dsp-tb-h" id="tablet-medical-title"><Icon name="medical" /> Thời gian y tế</h2>
          <div className="dsp-tb-meds">
            {CORNERS.map((k) => {
              const on = l.med[k].on;
              const seconds = left(k);
              return (
                <div key={k} className={`dsp-tb-med is-${k}`} role="group" aria-label={CORNER_LABEL[k]}>
                  <div className="dsp-tb-adj">
                    <IconButton icon="plus" label={`Thêm 1 giây y tế ${CORNER_LABEL[k]}`} className="kbtn" disabled={!!l.ended} onClick={() => medical.adjust(k, 1)} />
                    <IconButton icon="minus" label={`Bớt 1 giây y tế ${CORNER_LABEL[k]}`} className="kbtn" disabled={!!l.ended} onClick={() => medical.adjust(k, -1)} />
                  </div>
                  <b className="dsp-tb-sec" aria-label={`Còn ${seconds} giây`}>{seconds}</b>
                  <IconButton icon={on ? "pause" : "play"} label={`${on ? "Dừng" : "Chạy"} y tế ${CORNER_LABEL[k]}`} className={`kbtn is-${k}`} aria-pressed={on} disabled={!!l.ended} onClick={() => (on ? medical.stop(k) : medical.start(k))} />
                </div>
              );
            })}
          </div>
          <button type="button" className="kbtn" aria-pressed={l.med.both.on} disabled={!!l.ended} onClick={() => (l.med.both.on ? medical.stop("both") : medical.start("both"))}>
            <Icon name={l.med.both.on ? "pause" : "play"} /> Y tế cả hai góc · {left("both")} giây
          </button>
        </section>
        <div className="dsp-tb-group" role="group" aria-label="Đặt lại">
          <button type="button" className="kbtn is-danger" onClick={() => setResetFor(l.matchId)}>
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
