"use client";

import { VENUE_MODE } from "@/lib/venue-mode";
import { sendTimerCommand, sendVenue } from "./socket";
import type { Corner, MedicalCorner } from "./model";
import { playBell } from "./sounds";
import { useLive } from "./store";

// Nút đồng hồ chính của bàn điều khiển và Tablet. Chế độ venue: gửi lệnh lên laptop sân, màn hình đổi khi venue phát
// `state` mới. Backend giả: sửa store của tab như trước. Bước ±5/10/30 giây là lựa chọn của từng tab, không gửi venue.
export const clockControls = {
  /**
   * Bắt đầu / tiếp tục đồng hồ. Chuông chỉ khi bắt đầu từ IDLE và venue đã nhận lệnh (mất nối, bị từ chối thì im; tiếp
   * tục sau tạm dừng thì im). Âm thanh đã được mở khóa bằng chính cú bấm (listener pointerdown của sounds).
   */
  start: async () => {
    const { status, start } = useLive.getState();
    const fromIdle = status === "IDLE";
    if (!VENUE_MODE) start();
    const accepted = !VENUE_MODE || (await sendTimerCommand("timer_start")) === null;
    if (accepted && fromIdle) playBell();
  },
  pause: () => (VENUE_MODE ? void sendTimerCommand("timer_pause") : useLive.getState().pause()),
  reset: () => (VENUE_MODE ? void sendTimerCommand("timer_reset") : useLive.getState().reset()),
  /** Cộng (+1) hoặc trừ (−1) một bước giây của tab. */
  adjust: (dir: 1 | -1) => {
    const { step, adjust } = useLive.getState();
    return VENUE_MODE ? void sendTimerCommand("timer_adjust", { seconds: dir * step }) : adjust(dir);
  },
  /** Đặt thời lượng hiệp (giây); đồng hồ về đủ thời lượng mới. */
  setDuration: (seconds: number) =>
    VENUE_MODE ? void sendTimerCommand("timer_set_duration", { seconds }) : useLive.getState().patch({ rem: seconds, base: seconds }),
};

/** Takedown chạy song song với đồng hồ hiệp, luôn đếm lại từ đầu khi start. */
export const takedown = {
  start: () => VENUE_MODE ? void sendTimerCommand("takedown_start") : useLive.getState().startTakedown(),
  stop: () => VENUE_MODE ? void sendTimerCommand("takedown_stop") : useLive.getState().stopTakedown(),
  reset: () => VENUE_MODE ? void sendTimerCommand("takedown_reset") : useLive.getState().resetTakedown(),
};

/** Break theo hiệp; đóng popup không tự dừng đồng hồ. */
export const brk = {
  start: () => VENUE_MODE ? void sendTimerCommand("break_start") : useLive.getState().startBreak(),
  stop: () => VENUE_MODE ? void sendTimerCommand("break_stop") : useLive.getState().stopBreak(),
  close: () => VENUE_MODE ? void sendTimerCommand("break_close") : useLive.getState().closeBreak(),
  adjust: (seconds: number) => VENUE_MODE ? void sendTimerCommand("break_adjust", { seconds }) : useLive.getState().adjustBreak(seconds),
};

/** Lệnh y tế theo trận, không phụ thuộc hiệp đang chạy. */
function sendMedical(event: "medical_start" | "medical_stop" | "medical_adjust", corner: MedicalCorner, seconds?: number) {
  const { matchId } = useLive.getState();
  if (matchId) void sendVenue("desk", event, { matchId: Number(matchId), corner, seconds });
}

/** Quỹ y tế từng góc và lượt đếm riêng của cả hai góc. */
export const medical = {
  start: (corner: MedicalCorner) => VENUE_MODE ? sendMedical("medical_start", corner) : useLive.getState().startMedical(corner),
  stop: (corner: MedicalCorner) => VENUE_MODE ? sendMedical("medical_stop", corner) : useLive.getState().stopMedical(corner),
  adjust: (corner: Corner, seconds: number) => VENUE_MODE ? sendMedical("medical_adjust", corner, seconds) : useLive.getState().adjustMedical(corner, seconds),
};
