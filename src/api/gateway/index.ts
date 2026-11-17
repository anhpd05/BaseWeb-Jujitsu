// Gateway layer: the web app reaches the backend only through here (app. → api. → API Gateway → service).
export { identity, competition, commerce, scoring, venueClient, serviceClient, type Service } from "./client";
export { ApiError, type ApiErrorKind } from "./errors";
export { shouldRetry, retryDelay } from "./retry";
export { getSession, setSession, clearSession, useSession, type Session, type SessionUser, type InternalRole } from "./session";
export { MOCK_API } from "./transport";
