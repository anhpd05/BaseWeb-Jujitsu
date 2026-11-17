// Public API of the clubs feature ("CLB": club records managed by BTC; no login accounts).
export { ClubsView } from "./components/ClubsView";
export { useClubs, clubKeys } from "./hooks";
export type { Club } from "@/api/competition/clubs";
