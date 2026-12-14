// Public API of the live-scoring feature (vận hành sàn & chấm điểm trực tiếp).
export { TournamentsView } from "./components/TournamentsView";
export { VenueDeskStatus, VenueEventCard } from "./components/VenueDeskStatus";
export { VenueAuthGate } from "./components/VenueAuthGate";
export { ScoreSystemView } from "./components/ScoreSystemView";
export { HeadJudgeView } from "./components/HeadJudgeView";
export { Display1, Display2, Display3, Observer } from "./components/Displays";
export { TabletView } from "./components/TabletView";
export { useLive } from "./store";
export { useLiveCore, useVenueSocket } from "./hooks";
export { judgeControls } from "./judge-controls";
export { getJudgeSession, leaveJudgeSeat, useVenueStatus } from "./socket";
export { CORNERS, CORNER_LABEL, CORNER_SHORT, CRITERIA, JUDGE_POSITIONS, formatScore, technical, winningPoints, type Corner, type JudgePos } from "./model";
