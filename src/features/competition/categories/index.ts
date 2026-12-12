// Public API of the categories feature ("nội dung thi đấu").
export { useCategories, useCategory, useDisciplines, useApprovedList, useSetLocked, categoryKeys } from "./hooks";
export { stageOf, STAGES, lockBadge, bracketBadge, progressBadge, categoryLabels, ageRange, type CategoryStage } from "./model";
export type { CategorySummary, DisciplineSummary } from "@/api/competition/categories";
export { LockView, LockViewFallback } from "./components/LockView";
export { LockConfirmModal } from "./components/LockConfirmModal";
export { LockRequiredModal } from "./components/LockRequiredModal";
export { CategoryTiles } from "./components/CategoryTiles";
export { WeightsView } from "./components/WeightsView";
