import type { JudgeBoard, Stats } from "./model";

// Lần bấm điểm của máy giám định đã gửi mà venue chưa phát `state` có số mới (chế độ venue). score_update gửi giá trị
// tuyệt đối như MMA, nên lần bấm kế phải tính từ số vừa gửi chứ không từ snapshot cũ: hai lần "+" nhanh từ 3 phải gửi
// 4 rồi 5, không phải 4 hai lần.

/** Tên trường phiếu của MMA cho từng tiêu chí FE. */
export const SCORE_FIELD: Record<Exclude<keyof Stats, "fin">, string> = {
  oob: "out_of_bound",
  minus: "minus_point",
  warn: "warning",
  plus2: "plus_2point",
  td: "takedown",
  str: "striking",
};

// Khóa theo phiếu (trận + hiệp) rồi mới tới trường: số đang gửi của trận hay hiệp trước không được làm nền cho lần bấm
// ở phiếu mới (bàn vừa sang trận kế, hiệp vừa duyệt).
const sent = new Map<string, number>();
const inflight = new Set<Promise<unknown>>();

/** Khóa phiếu đang chấm của máy giám định. */
export const sheetKey = (matchId: string | number | null, round: number) => `${matchId}:${round}`;
const sentKey = (sheet: string, field: string) => `${sheet}|${field}`;

/** Giá trị nền cho lần bấm kế: số vừa gửi cho đúng phiếu này (nếu còn chờ), không thì số trên snapshot. */
export const baseValue = (sheet: string, field: string, snapshot: number) => sent.get(sentKey(sheet, field)) ?? snapshot;

/** Ghi nhận một lần gửi; lệnh bị từ chối thì bỏ số đã gửi để lần sau tính lại từ snapshot. */
export function trackSent(sheet: string, field: string, value: number, request: Promise<string | null>) {
  const key = sentKey(sheet, field);
  sent.set(key, value);
  const done = request.then((code) => {
    if (code && sent.get(key) === value) sent.delete(key);
  });
  inflight.add(done);
  void done.finally(() => inflight.delete(done));
}

/** Bảng chấm mới (dựng từ snapshot của phiếu `sheet`): bỏ số của phiếu khác, và số đã có đúng trên snapshot. */
export function settleSent(sheet: string, board: Pick<JudgeBoard, "red" | "blue">) {
  for (const key of sent.keys()) if (!key.startsWith(`${sheet}|`)) sent.delete(key);
  for (const corner of ["red", "blue"] as const)
    for (const [key, name] of Object.entries(SCORE_FIELD) as [keyof typeof SCORE_FIELD, string][]) {
      const field = sentKey(sheet, `${corner}_${name}`);
      if (sent.get(field) === board[corner][key]) sent.delete(field);
    }
}

/** Chờ mọi lần bấm đang gửi xong (trước khi nộp phiếu). */
export const flushSent = () => Promise.all([...inflight]);
