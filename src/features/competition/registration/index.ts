// Public API of the registration feature ("nhập đăng ký thay CLB & xác nhận hồ sơ").
export { ApprovalView } from "./components/ApprovalView";
export { PendingRegistrationsCard } from "./components/PendingRegistrationsCard";
export { RegistrationStatusBadge } from "./components/RegistrationStatusBadge";
export { RegisterEntriesView } from "./components/RegisterEntriesView";
export { useRegistrations, useRegistrationActions, registrationKeys } from "./hooks";
export type { RegistrationDTO } from "@/api/competition/registrations";
export { registrationView } from "./model";
