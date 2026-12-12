import type { BadgeTone } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { MatchStatus } from "@/types/domain";
import type { MatchDTO } from "@/api/competition/matches";

// Nhãn và màu trạng thái trận dùng chung cho thẻ đấu, bảng trận và sơ đồ.
export const MATCH_STATUS: Record<MatchStatus, { label: string; tone: BadgeTone }> = {
  SCHEDULED: { label: "Chưa diễn ra", tone: "blue" },
  FIGHTING: { label: "Đang đấu", tone: "live" },
  FINISHED: { label: "Đã kết thúc", tone: "neutral" },
  BYE: { label: "Miễn đấu", tone: "neutral" },
};

export const boutLabel = (m: Pick<MatchDTO, "bout">, none = "Chưa có số trận") => (m.bout ? `#${m.bout}` : none);

/** "Ngày 1 · 15/11" */
export const dayLabel = (m: Pick<MatchDTO, "day" | "date">) => (m.day && m.date ? `Ngày ${m.day} · ${formatDate(m.date).slice(0, 5)}` : "Chưa xếp ngày");

/** Short result label shown instead of the score once a match is finished ("SUB", "QĐ"...); null when the type is unknown. */
export const resultShort = (resultType: string | null) => (resultType ? RESULT_SHORT[resultType] ?? null : null);

/** Điểm theo thứ tự đỏ:xanh khi đang đấu, phương thức thắng khi kết thúc hoặc dấu gạch trước trận. */
export const scoreLabel = (m: Pick<MatchDTO, "status" | "scoreRed" | "scoreBlue" | "resultType">) =>
  m.status === "SCHEDULED" ? "—" : m.status === "FINISHED" ? resultShort(m.resultType) ?? "—" : `${m.scoreRed}:${m.scoreBlue}`;

const RESULT_SHORT: Record<string, string> = { KO: "KO", TKO: "TKO", SUBMISSION: "SUB", DECISION: "QĐ", WALKOVER: "BỎ CUỘC" };

// Nhãn phương thức thắng dùng khi xem và sửa kết quả.
export const RESULT_TYPES: { value: string; label: string }[] = [
  { value: "", label: "Không xác định" },
  { value: "SUBMISSION", label: "Khuất phục" },
  { value: "DECISION", label: "Thắng điểm" },
  { value: "WALKOVER", label: "Xử thắng do bỏ cuộc" },
  { value: "KO", label: "KO" },
  { value: "TKO", label: "TKO" },
];

/** KO/TKO are not Jujitsu results: offered only when the match already carries one, so old data stays editable. */
const LEGACY_RESULT_TYPES: Record<string, true> = { KO: true, TKO: true };
export const resultTypeOptions = (current: string) => RESULT_TYPES.filter((t) => !LEGACY_RESULT_TYPES[t.value] || t.value === current);
