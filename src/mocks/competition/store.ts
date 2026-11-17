import { ensureReferees } from "./referee-seed";
import { buildMockData } from "./seed";
import type { MockData } from "@/types/domain";

// Data owned by competition (competition_db + competition_content_db): events, clubs, athletes, categories,
// registrations, weigh-in, brackets, schedule, official results, referees, announcements, videos.
// Only competition's mock handlers read it; scoring reaches it solely through ./contracts (S1, E1).

let db: MockData | null = null;

export function getCompetitionDb(): MockData {
  if (!db) {
    db = buildMockData();
    ensureReferees(db);
  }
  return db;
}
