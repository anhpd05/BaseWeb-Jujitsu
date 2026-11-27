import type { BadgeTone } from "@/components/ui";
import { formatDate } from "@/lib/format";
import type { MatchStatus } from "@/types/domain";
import type { MatchDTO } from "@/api/competition/matches";

export const MATCH_STATUS: Record<MatchStatus, { label: string; tone: BadgeTone }> = {
  SCHEDULED: { label: "Chưa diễn ra", tone: "blue" },
  FIGHTING: { label: "Đang đấu", tone: "live" },
  FINISHED: { label: "Đã kết thúc", tone: "neutral" },
  BYE: { label: "BYE", tone: "neutral" },
};

export const boutLabel = (m: Pick<MatchDTO, "bout">, none = "Chưa có số trận") => (m.bout ? `#${m.bout}` : none);

/** "Ngày 1 · 15/11" */
export const dayLabel = (m: Pick<MatchDTO, "day" | "date">) => (m.day && m.date ? `Ngày ${m.day} · ${formatDate(m.date).slice(0, 5)}` : "Chưa xếp ngày");

export const scoreLabel = (m: Pick<MatchDTO, "status" | "scoreRed" | "scoreBlue">) => (m.status === "SCHEDULED" ? "—" : `${m.scoreRed} : ${m.scoreBlue}`);

/** CSS class of a corner line in bracket boxes / tables. */
export const sideClass = (s: { state: string }) => s.state;

export const RESULT_TYPES: { value: string; label: string }[] = [
  { value: "", label: "Không xác định" },
  { value: "SUBMISSION", label: "SUBMISSION · Khuất phục" },
  { value: "DECISION", label: "DECISION · Thắng điểm" },
  { value: "DRAW", label: "DRAW · Hòa" },
  { value: "WALKOVER", label: "WALKOVER · Xử thắng/bỏ cuộc" },
  { value: "NC", label: "NC · Không kết quả" },
  { value: "KO", label: "KO" },
  { value: "TKO", label: "TKO" },
];

/** KO/TKO are not Jujitsu results: offered only when the match already carries one, so old data stays editable. */
const LEGACY_RESULT_TYPES: Record<string, true> = { KO: true, TKO: true };
export const resultTypeOptions = (current: string) => RESULT_TYPES.filter((t) => !LEGACY_RESULT_TYPES[t.value] || t.value === current);
