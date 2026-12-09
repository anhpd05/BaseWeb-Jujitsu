// Public API of the live-scoring feature (vận hành sàn & chấm điểm trực tiếp).
export { TournamentsView } from "./components/TournamentsView";
export { VenueDeskStatus, VenueEventCard } from "./components/VenueDeskStatus";
export { ScoreSystemView } from "./components/ScoreSystemView";
export { HeadJudgeView } from "./components/HeadJudgeView";
export { Display1, Display2, Display3, Observer } from "./components/Displays";
export { TabletView } from "./components/TabletView";
export { useLive } from "./store";
export { useLiveCore, useVenueSocket } from "./hooks";
export { judgeControls, JUDGE_SEATS } from "./judge-controls";
export { getJudgeSession, useVenueStatus } from "./socket";
export { CRITERIA, JUDGE_POSITIONS, technical, winningPoints, type Corner, type JudgePos } from "./model";
