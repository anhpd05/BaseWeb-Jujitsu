"use client";

import { VENUE_MODE } from "@/lib/venue-mode";
import { JUDGE_POSITIONS, type Corner, type JudgePos, type PendingPair, type Stats } from "./model";
import { sendVenue } from "./socket";
import { requestPairing, useLive } from "./store";

// Nút của máy giám định (ghép ghế, bảng chấm) và tab Giám định của bàn. Chế độ venue: gửi lệnh tên MMA lên laptop sân,
// màn hình đổi khi venue phát `state` mới. Backend giả: sửa store của tab như trước.

type Counter = Exclude<keyof Stats, "fin">;

// Tên trường phiếu của MMA cho từng tiêu chí FE.
const SCORE_FIELD: Record<Counter, string> = {
  oob: "out_of_bound",
  minus: "minus_point",
  warn: "warning",
  plus2: "plus_2point",
  td: "takedown",
  str: "striking",
};

const seatNumber = (pos: JudgePos) => Number(pos.slice(1));

export const judgeControls = {
  /** Máy giám định gửi PIN + ghế đang chọn; chờ bàn duyệt. */
  submitPin: async () => {
    const { pin, pinPos, patch } = useLive.getState();
    if (!VENUE_MODE) return requestPairing();
    if (!/^\d{6}$/.test(pin)) return patch({ pair: "badpin" });
    const code = await sendVenue("pending", "submit_pin", { pincode: pin, position: seatNumber(pinPos) }, ["PIN_INVALID"]);
    patch({ pair: code === "PIN_INVALID" ? "used" : code ? "idle" : "waiting" });
  },
  /** +1 / −1 một tiêu chí; venue nhận giá trị tuyệt đối như score_update của MMA. */
  bump: (corner: Corner, key: Counter, d: 1 | -1) => {
    const { judge, round, bump } = useLive.getState();
    if (!VENUE_MODE) return bump(corner, key, d);
    void sendVenue("judge", "score_update", { round, [`${corner}_${SCORE_FIELD[key]}`]: Math.max(0, judge[corner][key] + d) });
  },
  /** Chọn / bỏ chọn kết thúc sớm (KO, TKO, SUB) cho một góc. */
  setFinish: (corner: Corner, finish: "KO" | "TKO" | "SUB") => {
    const { judge, round, setFinish } = useLive.getState();
    if (!VENUE_MODE) return setFinish(corner, finish);
    void sendVenue("judge", "score_update", { round, [`${corner}_finish_type`]: judge[corner].fin === finish ? "" : finish });
  },
  sendScores: () => {
    const { round, sendScores } = useLive.getState();
    return VENUE_MODE ? void sendVenue("judge", "score_submit", { round }) : sendScores();
  },
  reopen: () => {
    const { round, reopen } = useLive.getState();
    return VENUE_MODE ? void sendVenue("judge", "score_reopen", { round }) : reopen();
  },
  approvePair: (p: PendingPair) =>
    VENUE_MODE ? void sendVenue("desk", "approve_judge", { pendingToken: p.token }) : useLive.getState().approvePair(p.pos),
  rejectPair: (p: PendingPair) =>
    VENUE_MODE ? void sendVenue("desk", "reject_judge", { pendingToken: p.token }) : useLive.getState().rejectPair(p.pos),
  removeJudge: (pos: JudgePos) =>
    VENUE_MODE ? void sendVenue("desk", "remove_judge", { position: seatNumber(pos) }) : useLive.getState().removeJudge(pos),
};

/** Ghế máy giám định chọn được: venue có 3 ghế (J1–J3, như JUDGE_SEAT_COUNT của venue); backend giả có 5. */
export const JUDGE_SEATS: JudgePos[] = VENUE_MODE ? JUDGE_POSITIONS.slice(0, 3) : JUDGE_POSITIONS;
