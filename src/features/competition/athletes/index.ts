// Public API of the athletes feature ("VĐV": master athlete records kept per club, managed by BTC).
export { AthletesView } from "./components/AthletesView";
export { AthleteFormModal } from "./components/AthleteFormModal";
export { useAthletes, athleteKeys } from "./hooks";
export type { AthleteDTO } from "@/api/competition/athletes";
