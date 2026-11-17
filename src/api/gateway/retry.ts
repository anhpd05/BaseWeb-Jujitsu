import { ApiError } from "./errors";

// Retry rules of the web app. The gateway never retries and services retry their own calls (mục 3.2:
// "chỉ retry ở một tầng"), so the browser only retries reads that failed for infrastructure reasons.

const MAX_RETRIES = 2;

/** React Query `retry` for reads: only 429 / 503 / 504 / network, at most twice. Business errors fail at once. */
export function shouldRetry(failureCount: number, error: unknown) {
  return error instanceof ApiError && error.retriable && failureCount < MAX_RETRIES;
}

/** Exponential backoff 200 ms → 400 ms with full jitter, so clients rejected by nginx (429) do not retry in step. */
export const retryDelay = (attempt: number) => Math.round(200 * 2 ** attempt * (0.5 + Math.random()));
