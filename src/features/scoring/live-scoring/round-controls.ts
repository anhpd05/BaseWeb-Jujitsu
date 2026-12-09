"use client";

import { VENUE_MODE } from "@/lib/venue-mode";
import { JUDGE_POSITIONS, type JudgePos, type LiveState, type MatchResult } from "./model";
import { sendVenue } from "./socket";
import { useLive } from "./store";

// Nút hiệp và trận của bàn điều khiển: duyệt hiệp, sửa điểm đã duyệt, bật màn chiếu, hiệp phụ, đặt lại toàn trận, ghi
// kết quả. Chế độ venue: gửi lệnh tên MMA lên laptop sân, màn hình đổi khi venue phát `state` mới; trả mã lỗi (null =
// thành công) để modal tự xử lý. Backend giả: sửa store của tab như trước.

const seatNumber = (pos: JudgePos) => Number(pos.slice(1));

/** Số hiệp venue nhận từ khóa trong `rounds` ("1", "2"…; hiệp phụ "OT" là hiệp sau hiệp chính cuối). */
const roundNumber = (key: string, l: Pick<LiveState, "roundCount">) => (key === "OT" ? (l.roundCount ?? 0) + 1 : Number(key));

export const roundControls = {
  /** Duyệt cả hiệp như MMA: ghế đã gửi được duyệt, ghế chưa gửi bị bỏ qua. */
  approveRound: (key: string) => {
    const l = useLive.getState();
    if (VENUE_MODE) return void sendVenue("desk", "score_approve", { round: roundNumber(key, l) });
    for (const pos of JUDGE_POSITIONS) {
      const x = l.rounds[key]?.[pos];
      if (x && (x.state === "sent" || x.state === "scoring")) l.setScoreState(key, pos, x.state === "sent" ? "approved" : "skipped");
    }
  },
  /** Bật / tắt hiện điểm hiệp đã duyệt lên màn chiếu. */
  confirmRound: (key: string, on: boolean) => {
    const l = useLive.getState();
    return VENUE_MODE ? void sendVenue("desk", "confirm_round", { round: roundNumber(key, l), confirmed: on }) : l.setRoundDisplay(key, on);
  },
  /** Sửa điểm thắng hiệp của một ghế đã duyệt; backend giả chỉ ghi nhật ký. */
  editScore: (key: string, pos: JudgePos, red: number, blue: number) => {
    const l = useLive.getState();
    if (VENUE_MODE)
      return sendVenue("desk", "score_edit", { round: roundNumber(key, l), position: seatNumber(pos), red_winning_score: red, blue_winning_score: blue });
    l.log(`Sửa điểm ${pos} hiệp ${key}: ${red}-${blue}`);
    return Promise.resolve(null);
  },
  /** Tạo hiệp phụ; `force` khi bàn đã xác nhận trận chưa hòa. Venue trả OT_CONFIRM_REQUIRED (không hiện toast) để hỏi lại. */
  startOt: (force: boolean) => {
    if (VENUE_MODE) return sendVenue("desk", "start_ot", { force }, ["OT_CONFIRM_REQUIRED"]);
    useLive.getState().startOvertime();
    return Promise.resolve(null);
  },
  resetAll: () => {
    if (VENUE_MODE) return sendVenue("desk", "reset_all", {});
    useLive.getState().resetAll();
    return Promise.resolve(null);
  },
  /** Ghi kết quả trận (chỉ chế độ venue; backend giả đi qua useEndMatch). */
  updateResult: (result: MatchResult) => sendVenue("desk", "update_match_result", result),
};
