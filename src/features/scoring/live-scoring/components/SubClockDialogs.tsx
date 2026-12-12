"use client";

import { useEffect, useState } from "react";
import { Button, Modal } from "@/components/ui";
import { brk, takedown } from "../clock-controls";
import { breakRemaining, breakVisible, displayTime, takedownRemaining, takedownVisible, type LiveState } from "../model";

// Hộp Break và hộp Takedown của bàn điều khiển và Tablet (Dialog của ControlPanel, TabletTimeControlPanel ở MMA): số đếm
// cùng hai nút Dừng, Đóng. Hộp tự mở khi đồng hồ phụ hiện lên (nghỉ tự chạy sau hiệp, ném ngã bấm từ tab khác) và tự
// đóng khi nó tắt; đóng tay bằng nút X hoặc Esc chỉ ẩn hộp trên tab này.

/**
 * Trạng thái hai hộp theo `l` ở thời điểm `now`. `dialogs` đặt một lần trong màn; `openBreak`, `openTakedown` mở hộp từ
 * nút của màn (lệnh gửi riêng, không nằm trong hook này).
 */
export function useSubClockDialogs(l: LiveState, now: number) {
  const breakShown = breakVisible(l, now);
  const takedownShown = takedownVisible(l.td);
  const [breakOpen, setBreakOpen] = useState(false);
  const [takedownOpen, setTakedownOpen] = useState(false);
  useEffect(() => setBreakOpen(breakShown), [breakShown]);
  useEffect(() => setTakedownOpen(takedownShown), [takedownShown]);

  const dialogs = (
    <>
      {breakOpen && (
        <Modal
          open
          onClose={() => setBreakOpen(false)}
          size="sm"
          title="Điều khiển giờ nghỉ"
          eyebrow="Nghỉ giữa hiệp"
          actions={
            <>
              <Button icon="pause" disabled={!l.brk.on} onClick={brk.stop}>
                Dừng
              </Button>
              <Button
                onClick={() => {
                  // Đang chạy thì dừng trước rồi đóng, như MMA: số dừng ở giây đang dở trước khi gỡ khỏi màn chiếu.
                  if (l.brk.on) brk.stop();
                  brk.close();
                  setBreakOpen(false);
                }}
              >
                Đóng
              </Button>
            </>
          }
        >
          <div className="ss-sub is-break" role="timer" aria-label="Giờ nghỉ giữa hiệp">
            {displayTime(breakRemaining(l.brk, now), true)}
          </div>
        </Modal>
      )}
      {takedownOpen && (
        <Modal
          open
          onClose={() => setTakedownOpen(false)}
          size="sm"
          title="Điều khiển giờ ném ngã"
          eyebrow="20 giây"
          actions={
            <>
              <Button icon="pause" disabled={!l.td.on} onClick={takedown.stop}>
                Dừng
              </Button>
              <Button
                disabled={!takedownShown}
                onClick={() => {
                  takedown.reset();
                  setTakedownOpen(false);
                }}
              >
                Đóng
              </Button>
            </>
          }
        >
          <div className="ss-sub is-takedown" role="timer" aria-label="Giờ ném ngã 20 giây">
            {displayTime(takedownRemaining(l.td, now), true)}
          </div>
        </Modal>
      )}
    </>
  );

  return {
    dialogs,
    /**
     * Bấm nút `break`: đang chạy hoặc đang hiện thì chỉ mở lại hộp (không đếm lại số đang chạy hay đã dừng); chưa thì
     * gửi lệnh bắt đầu, hộp tự mở khi venue phát state có nghỉ (lệnh bị từ chối thì không mở hộp trống).
     */
    openBreak: () => {
      if (l.brk.on || l.brk.shown) setBreakOpen(true);
      else brk.start();
    },
    /** Bấm nút takedown: đếm lại 20 giây; hộp tự mở theo state, đang hiện (đã đóng tay bằng X) thì mở lại ngay. */
    openTakedown: () => {
      takedown.start();
      if (takedownShown) setTakedownOpen(true);
    },
  };
}
