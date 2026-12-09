"use client";

import { VENUE_MODE } from "@/lib/venue-mode";
import { JUDGE_POSITIONS, type JudgePos, type LiveState, type MatchResult } from "./model";
import { sendVenue, sendVenueAck } from "./socket";
import { useLive } from "./store";

// Nút hiệp và trận của bàn điều khiển: duyệt hiệp, sửa điểm đã duyệt, bật màn chiếu, hiệp phụ, đặt lại toàn trận, ghi
// kết quả. Chế độ venue: gửi lệnh tên MMA lên laptop sân, màn hình đổi khi venue phát `state` mới; trả mã lỗi (null =
// thành công) để modal tự xử lý. Backend giả: sửa store của tab như trước.

const seatNumber = (pos: JudgePos) => Number(pos.slice(1));
/** Số hiệp venue nhận từ khóa trong `rounds` ("1", "2"…; hiệp phụ "OT" là hiệp sau hiệp chính cuối). */
const roundNumber = (key: string, l: Pick<LiveState, "roundCount">) => (key === "OT" ? (l.roundCount ?? 0) + 1 : Number(key));

/** Lệnh bàn kèm trận màn đang hiện: venue từ chối (STALE_COMMAND) nếu laptop đã sang trận khác. */
const sendDesk = (event: string, payload: object, quiet?: string[]) =>
  sendVenue("desk", event, { matchId: Number(useLive.getState().matchId), ...payload }, quiet);

/** Kết quả hiện tại venue gửi kèm OT_CONFIRM_REQUIRED (tallyVerdict của MMA trên các hiệp đã duyệt). */
export type OtVerdict = { verdict: "RED" | "BLUE" | "DRAW"; redVotes: number; blueVotes: number; drawVotes: number };

export const roundControls = {
  /** Duyệt cả hiệp như MMA: ghế đã gửi được duyệt, ghế chưa gửi bị bỏ qua. */
  approveRound: (key: string) => {
    const l = useLive.getState();
    if (VENUE_MODE) return void sendDesk("score_approve", { round: roundNumber(key, l) });
    for (const pos of JUDGE_POSITIONS) {
      const x = l.rounds[key]?.[pos];
      if (x && (x.state === "sent" || x.state === "scoring")) l.setScoreState(key, pos, x.state === "sent" ? "approved" : "skipped");
    }
  },
  /** Bật / tắt hiện điểm hiệp đã duyệt lên màn chiếu. */
  confirmRound: (key: string, on: boolean) => {
    const l = useLive.getState();
    return VENUE_MODE ? void sendDesk("confirm_round", { round: roundNumber(key, l), confirmed: on }) : l.setRoundDisplay(key, on);
  },
  /** Sửa điểm thắng hiệp của một ghế đã duyệt; backend giả chỉ ghi nhật ký. */
  editScore: (key: string, pos: JudgePos, red: number, blue: number) => {
    const l = useLive.getState();
    if (VENUE_MODE) return sendDesk("score_edit", { round: roundNumber(key, l), position: seatNumber(pos), red_winning_score: red, blue_winning_score: blue });
    l.log(`Sửa điểm ${pos} hiệp ${key}: ${red}-${blue}`);
    return Promise.resolve(null);
  },
  /**
   * Tạo hiệp phụ; `force` khi bàn đã xác nhận trận chưa hòa. Trả null khi đã tạo, kết quả hiện tại khi venue hỏi lại vì
   * trận chưa hòa (OT_CONFIRM_REQUIRED, không hiện toast), mã lỗi khi bị từ chối.
   */
  startOt: async (force: boolean): Promise<OtVerdict | string | null> => {
    if (!VENUE_MODE) {
      useLive.getState().startOvertime();
      return null;
    }
    const ack = await sendVenueAck("desk", "start_ot", { matchId: Number(useLive.getState().matchId), force }, ["OT_CONFIRM_REQUIRED"]);
    if (ack.ok) return null;
    if (ack.code !== "OT_CONFIRM_REQUIRED") return ack.code;
    const { verdict, redVotes, blueVotes, drawVotes } = ack as unknown as OtVerdict;
    return { verdict, redVotes, blueVotes, drawVotes };
  },
  resetAll: () => {
    if (VENUE_MODE) return sendDesk("reset_all", {});
    useLive.getState().resetAll();
    return Promise.resolve(null);
  },
  /** Ghi kết quả trận `matchId` (trận lúc mở hộp thoại; chỉ chế độ venue, backend giả đi qua useEndMatch). */
  updateResult: (matchId: string, result: MatchResult) => sendVenue("desk", "update_match_result", { matchId: Number(matchId), ...result }),
};
