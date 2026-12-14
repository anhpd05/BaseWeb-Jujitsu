// scoring · phiếu điểm đã duyệt của từng giám định theo hiệp, đọc từ match_scores của scoring writer (scoring_db).
// Tra qua API Gateway: GET /admin/events/:eventId/scores?bout=, cần quyền MATCH_SCORES_VIEW.
import { scoring } from "@/lib/http";
import { downloadXlsx } from "@/lib/xlsx";

export type ScoreLine = { tech: number; win: number; pen: number; fin: number };
export type JudgeScore = {
  judge: string;
  approved: boolean;
  red: ScoreLine;
  blue: ScoreLine;
};
export type ScoreRound = { round: number; judges: JudgeScore[] };

export type ScoreLookup =
  | { state: "notfound" }
  | {
      state: "nopoints";
      match: { category: string; round: string; red: string; blue: string };
    }
  | {
      state: "ok";
      source: "live" | "archive";
      match: { category: string; round: string; red: string; blue: string };
      rounds: ScoreRound[];
    };

/** Per-judge score sheet of a bout: the live document while fighting, the archived checkpoint after. */
export const lookupScore = (eventId: string, bout: string) => scoring.get<ScoreLookup>(`/admin/events/${eventId}/scores`, { bout });

/** Kết quả trận sân gửi khi chốt (scoring lưu kèm phiếu). */
export interface IDayScoreResult {
  winCorner: "RED" | "BLUE";
  resultType: string | null;
  finishRound: number | null;
  finishTime: string | null;
  description: string | null;
}

/** Phiếu điểm cả ngày như scoring trả (GET /admin/events/:eventId/scores/days/:day); trận theo thứ tự sàn, hàng chờ. */
export interface IDayScores {
  eventName: string;
  day: number;
  date: string;
  matches: {
    slot: string;
    bout: number | null;
    category: string;
    round: string;
    red: string;
    blue: string;
    result: IDayScoreResult | null;
    rounds: ScoreRound[];
  }[];
}

// Một dòng kết quả cho file: "Đỏ thắng · KO · hiệp 2 · 01:30".
const resultCell = (r: IDayScoreResult | null) =>
  r ? [r.winCorner === "RED" ? "Đỏ thắng" : "Xanh thắng", r.resultType, r.finishRound && `hiệp ${r.finishRound}`, r.finishTime].filter(Boolean).join(" · ") : "";

/** Dựng trang tính lịch sử điểm: mỗi dòng một phiếu (trận × hiệp × giám định); trận chưa có phiếu vẫn có một dòng. */
export function toScoreSheetRows(data: IDayScores): (string | number | null)[][] {
  return data.matches.flatMap((m) => {
    const match = [m.slot, m.bout, m.category, m.round, m.red, m.blue, resultCell(m.result)];
    const sheets = m.rounds.flatMap((r) => r.judges.map((j) => ({ round: r.round, j })));
    if (!sheets.length) return [[...match, null, null, null, null, null, null, null, null, null, null, null]];
    return sheets.map(({ round, j }) => [
      ...match,
      round,
      j.judge,
      j.approved ? "Đã duyệt" : "Không nộp",
      j.red.tech,
      j.red.win,
      j.red.pen,
      j.red.fin,
      j.blue.tech,
      j.blue.win,
      j.blue.pen,
      j.blue.fin,
    ]);
  });
}

/** Tải file Excel lịch sử điểm của một ngày đã công bố; trả số ngày. Lịch chưa công bố thì scoring báo lỗi. */
export async function exportScoreHistory(eventId: string, day: number): Promise<number> {
  const data = await scoring.get<IDayScores>(`/admin/events/${eventId}/scores/days/${day}`);
  await downloadXlsx(`lich-su-diem-giai-${eventId}-ngay-${day}.xlsx`, [
    {
      name: `Ngày ${data.day} (${data.date})`,
      header: ["Sàn", "Trận số", "Nội dung", "Vòng", "Góc đỏ", "Góc xanh", "Kết quả", "Hiệp", "Giám định", "Phiếu", "Đỏ kỹ thuật", "Đỏ điểm thắng", "Đỏ phạt", "Đỏ kết thúc", "Xanh kỹ thuật", "Xanh điểm thắng", "Xanh phạt", "Xanh kết thúc"],
      rows: toScoreSheetRows(data),
    },
  ]);
  return day;
}
