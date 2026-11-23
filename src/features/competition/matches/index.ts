// Public API of the matches feature (trận đấu: list, detail, result correction, score lookup).
export { MatchesView } from "./components/MatchesView";
export { Corner } from "./components/Corner";
export { FightRow, fightScore, kgOf } from "./components/FightRow";
export { MatchDialogs, useMatchDialogs } from "./components/MatchDialogs";
export { useMatches, useMatch, useDays, matchKeys } from "./hooks";
export { MATCH_STATUS, boutLabel, dayLabel, scoreLabel } from "./model";
export type { MatchDTO, Side, ResultInput } from "@/api/competition/matches";
