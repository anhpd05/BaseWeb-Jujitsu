// Axios dùng chung của cả web: src/api/<service>/*.ts gọi BE qua các client ở đây. Kiểu dữ liệu nằm ở src/types.
export {
  identity,
  competition,
  commerce,
  scoring,
  venueClient,
  serviceClient,
  isRealTarget,
  saveAccessToken,
  hasAccessTokenCookie,
  refreshAccessToken,
  endLocalSession,
  setPermissionDeniedHandler,
} from "./custom.axios";
export { ApiError, shouldRetry, retryDelay } from "./errors";
