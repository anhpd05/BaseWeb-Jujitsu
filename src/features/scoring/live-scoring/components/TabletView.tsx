"use client";

import { useState } from "react";
import { Badge, Icon, IconButton } from "@/components/ui";
import { clockControls, medical } from "../clock-controls";
import { useLiveCore, useVenueSocket } from "../hooks";
import { CORNERS, medicalRemaining, STATUS_BADGE, type Corner } from "../model";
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
    <DisplayFrame title="Time Control via Tablet" c={c} tone="ground" lang="en" aside={<Badge tone={STATUS_BADGE[l.status]}>{c.statusLabel}</Badge>}>
      <div className="dsp-tb">
        <div className="dsp-tb-corners">
          {CORNERS.map((k) => (
            <section key={k} className={`dsp-tb-corner is-${k}`} aria-label={k.toUpperCase()}>
              <span className="dsp-tag">{k.toUpperCase()}</span>
              <b>{c[k].name}</b>
            </section>
          ))}
        </div>
        <div className="dsp-tb-time">
          <div className={`dsp-tb-clock${c.low ? " is-low" : ""}`}>{c.clock}</div>
          <div className="dsp-round">{l.ot ? "OT" : `Round ${l.timerRound ?? l.round}${l.roundCount ? `/${l.roundCount}` : ""}`}</div>
        </div>
        <div className="dsp-tb-group" role="group" aria-label="Clock">
          <button type="button" className="kbtn is-go" disabled={!!l.ended} onClick={() => void clockControls.start()}>
            <Icon name="play" /> START
          </button>
          <button type="button" className="kbtn" onClick={clockControls.pause}>
            <Icon name="pause" /> PAUSE
          </button>
          <button type="button" className="kbtn" aria-label={`Subtract ${l.step} seconds`} onClick={() => clockControls.adjust(-1)}>
            -{l.step}s
          </button>
          <button type="button" className="kbtn" aria-label={`Add ${l.step} seconds`} onClick={() => clockControls.adjust(1)}>
            +{l.step}s
          </button>
        </div>
        <div className="dsp-tb-group" role="group" aria-label="Sub clocks">
          <button type="button" className="kbtn" onClick={clockControls.reset}>
            <Icon name="refresh" /> RESET
          </button>
          <button type="button" className="kbtn" aria-pressed={l.brk.on} disabled={running || !!l.ended} onClick={subClocks.openBreak}>
            Break
          </button>
          <button type="button" className="kbtn" aria-pressed={l.td.on} disabled={!!l.ended || l.status === "STOPPED"} onClick={subClocks.openTakedown}>
            <Icon name="clock" /> Takedown Start/Reset
          </button>
          <button type="button" className="kbtn" disabled={l.otUsed || ot.busy} onClick={ot.start}>
            OT{l.otUsed && <Icon name="check" />}
          </button>
        </div>
        <section className="dsp-tb-medical" aria-labelledby="tablet-medical-title">
          <h2 className="dsp-tb-h" id="tablet-medical-title"><Icon name="medical" /> Medical Time</h2>
          <div className="dsp-tb-meds">
            {CORNERS.map((k) => {
              const on = l.med[k].on;
              const seconds = left(k);
              return (
                <div key={k} className={`dsp-tb-med is-${k}`} role="group" aria-label={k.toUpperCase()}>
                  <div className="dsp-tb-adj">
                    <IconButton icon="plus" label={`Medical time +1s, ${k.toUpperCase()}`} className="kbtn" disabled={!!l.ended} onClick={() => medical.adjust(k, 1)} />
                    <IconButton icon="minus" label={`Medical time -1s, ${k.toUpperCase()}`} className="kbtn" disabled={!!l.ended} onClick={() => medical.adjust(k, -1)} />
                  </div>
                  <b className="dsp-tb-sec" aria-label={`${seconds}s left`}>{seconds}</b>
                  <IconButton icon={on ? "pause" : "play"} label={`${on ? "Stop" : "Start"} medical, ${k.toUpperCase()}`} className={`kbtn is-${k}`} aria-pressed={on} disabled={!!l.ended} onClick={() => (on ? medical.stop(k) : medical.start(k))} />
                </div>
              );
            })}
          </div>
          <button type="button" className="kbtn" aria-pressed={l.med.both.on} disabled={!!l.ended} onClick={() => (l.med.both.on ? medical.stop("both") : medical.start("both"))}>
            <Icon name={l.med.both.on ? "pause" : "play"} /> BOTH <Icon name="medical" /> {left("both")}s
          </button>
        </section>
        <div className="dsp-tb-group" role="group" aria-label="Reset">
          <button type="button" className="kbtn is-danger" onClick={() => setResetFor(l.matchId)}>
            RESET ALL
          </button>
        </div>
      </div>
      {ot.modal}
      {subClocks.dialogs}
      {resetFor && resetFor === l.matchId && <ResetAllModal matchId={resetFor} onClose={() => setResetFor(null)} />}
    </DisplayFrame>
  );
}
