// Public API of the referees feature (trọng tài của giải, hồ sơ trọng tài, phân công).
export { RefereesView } from "./components/RefereesView";
export { AssignView } from "./components/AssignView";
export { RefereeCatalogList, CatalogRefereeDetail } from "./components/CatalogView";
export { useEventReferees, refereeKeys } from "./hooks";
export type { EventRefereeDTO } from "@/api/competition/referees";
