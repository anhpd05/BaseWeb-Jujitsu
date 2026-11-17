// Error contract between the API Gateway and the web app (báo cáo kiến trúc, mục 3.2):
// business rule violations come back as 4xx with a code and are never retried;
// 503 = dependency unavailable / circuit open, 504 = waited too long; 429 = nginx rate limit.

export type ApiErrorKind =
  | "business" // 400, 409, 422… — show the message, do not retry
  | "unauthorized" // 401 — token missing/expired and refresh failed
  | "forbidden" // 403 — signed in but the role lacks the permission
  | "notFound" // 404
  | "rateLimited" // 429 — nginx limit_req, retry with jitter
  | "unavailable" // 503 — service or dependency down, circuit open
  | "timeout" // 504 or the 10 s client timeout
  | "network"; // no response at all

const KIND_BY_STATUS: Record<number, ApiErrorKind> = {
  401: "unauthorized",
  403: "forbidden",
  404: "notFound",
  429: "rateLimited",
  503: "unavailable",
  504: "timeout",
};

/** Every failure of an API call. `message` is safe to show to the user. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;

  constructor(
    message: string,
    readonly status = 0,
    /** Business error code from the service, e.g. "CATEGORY_LOCKED". */
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.kind = status === 0 ? "network" : (KIND_BY_STATUS[status] ?? (status >= 500 ? "unavailable" : "business"));
  }

  /** Infrastructure failures may succeed on a later attempt; business errors never do. */
  get retriable() {
    return this.kind === "rateLimited" || this.kind === "unavailable" || this.kind === "timeout" || this.kind === "network";
  }
}

const FALLBACK: Record<ApiErrorKind, string> = {
  business: "Yêu cầu không hợp lệ.",
  unauthorized: "Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.",
  forbidden: "Tài khoản không có quyền thực hiện thao tác này.",
  notFound: "Không tìm thấy dữ liệu.",
  rateLimited: "Hệ thống đang đông, thử lại sau ít giây.",
  unavailable: "Dịch vụ tạm thời không sẵn sàng, thử lại sau.",
  timeout: "Máy chủ phản hồi quá lâu, thử lại sau.",
  network: "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.",
};

/** Builds the error of a non-2xx response from its JSON body `{ message, code }`. */
export function errorFromResponse(status: number, body: unknown): ApiError {
  const b = (body ?? {}) as { message?: string; code?: string };
  const e = new ApiError("", status, b.code);
  return new ApiError(b.message || FALLBACK[e.kind], status, b.code);
}

export const networkError = () => new ApiError(FALLBACK.network, 0);
export const timeoutError = () => new ApiError(FALLBACK.timeout, 504);
