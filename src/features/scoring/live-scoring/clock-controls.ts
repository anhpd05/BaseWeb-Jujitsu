"use client";

import { VENUE_MODE } from "@/lib/venue-mode";
import { sendTimerCommand } from "./socket";
import { useLive } from "./store";

// Nút đồng hồ chính của bàn điều khiển và Tablet. Chế độ venue: gửi lệnh lên laptop sân, màn hình đổi khi venue phát
// `state` mới. Backend giả: sửa store của tab như trước. Bước ±5/10/30 giây là lựa chọn của từng tab, không gửi venue.
export const clockControls = {
  start: () => (VENUE_MODE ? void sendTimerCommand("timer_start") : useLive.getState().start()),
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
