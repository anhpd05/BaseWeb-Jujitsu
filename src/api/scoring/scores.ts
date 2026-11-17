// scoring · phiếu điểm từng giám định (match_scores trong scoring_db), tra qua API Gateway.
import { scoring } from "@/api/gateway";

export type ScoreLine = { tech: number; win: number; pen: number; fin: number };
export type JudgeScore = {
  judge: string;
  approved: boolean;
  red: ScoreLine;
  blue: ScoreLine;
};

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
      judges: JudgeScore[];
    };

/** Per-judge score sheet of a bout: the live document while fighting, the archived checkpoint after. */
export const lookupScore = (eventId: string, bout: string) => scoring.get<ScoreLookup>(`/events/${eventId}/scores`, { bout });

/** Score history file of a competition day; returns the day. (Mock: nothing is downloaded.) */
export const exportScoreHistory = (eventId: string, day: number) => scoring.post<number>(`/events/${eventId}/scores/export`, { day });
