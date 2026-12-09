// scoring · phiếu điểm đã duyệt của từng giám định theo hiệp, đọc từ match_scores của scoring writer (scoring_db).
// Tra qua API Gateway: GET /admin/events/:eventId/scores?bout=, cần quyền MATCH_SCORES_VIEW.
import { scoring } from "@/lib/http";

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

/** Score history file of a competition day; returns the day. (Mock: nothing is downloaded.) */
export const exportScoreHistory = (eventId: string, day: number) => scoring.post<number>(`/events/${eventId}/scores/export`, { day });
