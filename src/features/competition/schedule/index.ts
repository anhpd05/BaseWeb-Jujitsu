// Public API of the schedule feature (lịch thi đấu: mat board; the spectator screen is the public /lich-thi-dau).
export { ScheduleView } from "./components/ScheduleView";
export { TimelineBand } from "./components/ScheduleTimeline";
export { useSchedule, scheduleKeys } from "./hooks";
export { timeAt, weekday } from "./model";
export type { BoardSlot, ScheduleState } from "@/api/competition/schedule";
