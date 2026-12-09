// Public API of the live-scoring feature (vận hành sàn & chấm điểm trực tiếp).
export { TournamentsView } from "./components/TournamentsView";
export { DeskGate } from "./components/DeskGate";
export { VenueDeskShell } from "./components/VenueDeskShell";
export { ScoreSystemView } from "./components/ScoreSystemView";
export { HeadJudgeView } from "./components/HeadJudgeView";
export { Display1, Display2, Display3, Observer } from "./components/Displays";
export { TabletView } from "./components/TabletView";
export { useLive, requestPairing } from "./store";
export { useLiveCore } from "./hooks";
export { CRITERIA, JUDGE_POSITIONS, technical, winningPoints, type Corner, type JudgePos } from "./model";
