"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge } from "@/components/ui";
import { useLiveCore } from "../hooks";
import { mmss, STATUS_BADGE, subRemaining } from "../model";
import { useLive } from "../store";
import { OvertimeModal, ResetAllModal } from "./ScoreSystemModals";

/** Tablet clock control used next to the mat: big buttons for the timer operations. */
export function TabletView() {
  const router = useRouter();
  const c = useLiveCore();
  const { l, now } = c;
  const live = useLive();
  const [dialog, setDialog] = useState<"ot" | "reset" | null>(null);

  return (
    <div className="fs">
      <h1 className="sr-only">Tablet đồng hồ</h1>
      <div className="fs-tablet">
        <div className="tb-head">
          <div>
            <div style={{ fontSize: 12, color: "var(--faint)" }}>{`${c.slot} · Trận ${c.bout}`}</div>
            <b>{c.category}</b>
          </div>
          <div className="row">
            <Badge tone={STATUS_BADGE[l.status]}>{c.statusLabel}</Badge>
            <span className="tbqr">QR ghép</span>
          </div>
        </div>
        <div className="tb-names">
          <span className="r">{c.red.name}</span>
          <span>{c.roundLabel}</span>
          <span className="b">{c.blue.name}</span>
        </div>
        <div className={`tb-clock ${c.lowCls}`}>{c.clock}</div>
        <div className="tb-grid">
          <button type="button" className="tbb go" onClick={live.start}>
            ▶ START
          </button>
          <button type="button" className="tbb" onClick={live.pause}>
            ❚❚ PAUSE
          </button>
          <button type="button" className="tbb" onClick={() => live.adjust(-1)}>
            − giây
          </button>
          <button type="button" className="tbb" onClick={() => live.adjust(1)}>
            + giây
          </button>{" "}
          <button type="button" className="tbb" onClick={live.reset}>
            Reset
          </button>
          <button type="button" className="tbb" onClick={live.toggleBreak}>
            {l.brk.on ? mmss(subRemaining(l.brk, now)) : "Nghỉ"}
          </button>
          <button type="button" className="tbb" onClick={live.toggleTakedown}>
            {l.td.on ? mmss(subRemaining(l.td, now)) : "Takedown 20s"}
          </button>
          <button type="button" className="tbb" onClick={() => setDialog("ot")}>
            Hiệp phụ OT
          </button>{" "}
          <button type="button" className="tbb r" onClick={() => live.toggleMedical("red")}>
            {l.med.red.on ? "Dừng y tế đỏ" : "Y tế đỏ"}
          </button>
          <button type="button" className="tbb b" onClick={() => live.toggleMedical("blue")}>
            {l.med.blue.on ? "Dừng y tế xanh" : "Y tế xanh"}
          </button>
          <button type="button" className="tbb warn" onClick={() => setDialog("reset")}>
            Reset all
          </button>
          <button type="button" className="tbb" onClick={() => (window.history.length > 1 ? router.back() : router.push("/headjudge/scoreSystem"))}>
            Thoát
          </button>{" "}
        </div>
      </div>
      {dialog === "ot" && <OvertimeModal onClose={() => setDialog(null)} />}
      {dialog === "reset" && <ResetAllModal onClose={() => setDialog(null)} />}
    </div>
  );
}
