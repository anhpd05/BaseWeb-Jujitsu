"use client";

import { activeMedicalCorner, breakRemaining, breakVisible, CORNER_LABEL, displayTime, medicalRemaining, takedownRemaining, takedownVisible, type LiveState } from "../model";

// Popup đồng hồ phụ phủ lên bảng điểm Trình chiếu 1, 2 (BreakTimerPopup, TakedownTimerPopup, MedicalTimerPopup của MMA):
// chỉ hiển thị, không có nút; không thay đồng hồ chính. Đặt trong `.sb-stage`.

/** `tenths`: Trình chiếu 1 hiện thêm một chữ số thập phân, Trình chiếu 2 chỉ M:SS. */
export function SubClockPopups({ l, now, tenths }: { l: LiveState; now: number; tenths: boolean }) {
  const medical = activeMedicalCorner(l.med);
  const show = (sec: number) => displayTime(sec, tenths);
  return (
    <>
      {breakVisible(l, now) && (
        <div className="sbp-break" role="status">
          <span className="sbp-label">Nghỉ giữa hiệp</span>
          <b className="sbp-num">{show(breakRemaining(l.brk, now))}</b>
        </div>
      )}
      {takedownVisible(l.td) && (
        <div className="sbp-wrap" role="status">
          <div className="sbp-box is-takedown">
            <span className="sbp-label">Ném ngã · 20 giây</span>
            <b className="sbp-num">{show(takedownRemaining(l.td, now))}</b>
          </div>
        </div>
      )}
      {medical && (
        <div className="sbp-wrap" role="status">
          <div className={`sbp-box is-med-${medical}`}>
            <span className="sbp-label">Y tế</span>
            <span className="sbp-corner">{medical === "both" ? "Cả hai góc" : CORNER_LABEL[medical]}</span>
            <b className="sbp-num">{show(medicalRemaining(l.med[medical], now))}</b>
          </div>
        </div>
      )}
    </>
  );
}
