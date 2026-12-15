"use client";

import { messageForCode } from "@/lib/http/errors";
import { VENUE_MODE } from "@/lib/venue-mode";
import { toast } from "@/store/toast";
import { type Corner, type JudgePos, type PendingPair, type Stats } from "./model";
import { baseValue, flushSent, SCORE_FIELD, sheetKey, trackSent } from "./score-inflight";
import { sendVenue } from "./socket";
import { requestPairing, useLive } from "./store";

// Nút của máy giám định (ghép ghế, bảng chấm) và tab Giám định của bàn. Chế độ venue: gửi lệnh tên MMA lên laptop sân,
// màn hình đổi khi venue phát `state` mới. Backend giả: sửa store của tab như trước.

type Counter = Exclude<keyof Stats, "fin">;

const seatNumber = (pos: JudgePos) => Number(pos.slice(1));

/**
 * Câu báo khi ACCEPT bị venue từ chối vì ghế còn người giữ (SEAT_TAKEN): chỉ cách gỡ ghế theo máy đang giữ ghế, thường
 * là máy cũ đã mất phiên (ngoại tuyến). Không thấy ghế trong state thì dùng câu chung của mã lỗi.
 */
export function seatTakenMessage(pos: JudgePos, seat: { online: boolean } | undefined) {
  if (!seat) return messageForCode("SEAT_TAKEN");
  return seat.online
    ? `Ghế ${pos} đang có giám định (trực tuyến). Muốn thay máy thì bấm Remove ${pos} rồi ACCEPT lại.`
    : `Ghế ${pos} đang có máy cũ (ngoại tuyến). Bấm Remove ${pos} rồi ACCEPT lại.`;
}

async function approveVenuePair(p: PendingPair) {
  const code = await sendVenue("desk", "approve_judge", { pendingToken: p.token }, ["SEAT_TAKEN"]);
  if (code !== "SEAT_TAKEN") return;
  const seat = useLive.getState().judges.find((j) => j.pos === p.pos && j.name);
  toast(seatTakenMessage(p.pos, seat), "err");
}

// Đích lệnh phiếu: trận và hiệp màn giám định đang hiện. Venue từ chối lệnh nhắm trận khác (STALE_COMMAND), để lệnh trễ
// của trận vừa xong không ghi vào phiếu trận kế khi bàn đã sang trận.
const sheetTarget = () => {
  const { matchId, round } = useLive.getState();
  return { matchId: Number(matchId), round };
};

export const judgeControls = {
  /** Máy giám định gửi PIN + ghế đang chọn; chờ bàn duyệt. */
  submitPin: async () => {
    const { pin, pinPos, patch } = useLive.getState();
    if (!VENUE_MODE) return requestPairing();
    if (!/^\d{6}$/.test(pin)) return patch({ pair: "badpin" });
    const code = await sendVenue("pending", "submit_pin", { pincode: pin, position: seatNumber(pinPos) }, ["PIN_INVALID"]);
    patch({ pair: code === "PIN_INVALID" ? "used" : code ? "idle" : "waiting" });
  },
  /** +1 / −1 một tiêu chí; venue nhận giá trị tuyệt đối như score_update của MMA, tính từ số vừa gửi nếu còn chờ. */
  bump: (corner: Corner, key: Counter, d: 1 | -1) => {
    const { judge, bump, matchId, round } = useLive.getState();
    if (!VENUE_MODE) return bump(corner, key, d);
    const sheet = sheetKey(matchId, round);
    const field = `${corner}_${SCORE_FIELD[key]}`;
    const value = Math.max(0, baseValue(sheet, field, judge[corner][key]) + d);
    trackSent(sheet, field, value, sendVenue("judge", "score_update", { ...sheetTarget(), [field]: value }));
  },
  /** Chọn / bỏ chọn kết thúc sớm (KO, TKO, SUB) cho một góc. */
  setFinish: (corner: Corner, finish: "KO" | "TKO" | "SUB") => {
    const { judge, setFinish } = useLive.getState();
    if (!VENUE_MODE) return setFinish(corner, finish);
    void sendVenue("judge", "score_update", { ...sheetTarget(), [`${corner}_finish_type`]: judge[corner].fin === finish ? "" : finish });
  },
  /** Nộp phiếu; chế độ venue chờ các lần bấm đang gửi xong để phiếu nộp đủ điểm (đích chốt lúc bấm, không theo trận mới). */
  sendScores: async () => {
    if (!VENUE_MODE) return useLive.getState().sendScores();
    const target = sheetTarget();
    await flushSent();
    await sendVenue("judge", "score_submit", target);
  },
  reopen: () => (VENUE_MODE ? void sendVenue("judge", "score_reopen", sheetTarget()) : useLive.getState().reopen()),
  approvePair: (p: PendingPair) => (VENUE_MODE ? void approveVenuePair(p) : useLive.getState().approvePair(p.pos)),
  rejectPair: (p: PendingPair) =>
    VENUE_MODE ? void sendVenue("desk", "reject_judge", { pendingToken: p.token }) : useLive.getState().rejectPair(p.pos),
  removeJudge: (pos: JudgePos) =>
    VENUE_MODE ? void sendVenue("desk", "remove_judge", { position: seatNumber(pos) }) : useLive.getState().removeJudge(pos),
};
