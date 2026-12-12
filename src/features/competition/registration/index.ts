// Public API of the registration feature ("nhập đăng ký thay CLB & xác nhận hồ sơ").
export { ApprovalView } from "./components/ApprovalView";
export { RegistrationStatusBadge } from "./components/RegistrationStatusBadge";
export { RegisterEntriesView, RegisterEntriesFallback } from "./components/RegisterEntriesView";
export { useRegistrations, useRegistrationSummary, useRegistrationBreakdown, useRegistrationActions, registrationKeys } from "./hooks";
export type { RegistrationDTO } from "@/api/competition/registrations";
export { registrationView } from "./model";
