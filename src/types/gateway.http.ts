// Kiểu của lớp HTTP gọi API Gateway (src/lib/http) và backend giả (src/mocks): đích request, tùy chọn gọi, loại lỗi.

/** Đích một request có thể tới: 4 service sau gateway hoặc laptop sân. */
export type Target = "identity" | "competition" | "commerce" | "scoring" | "venue";

/** Service đứng sau API Gateway (mọi đích trừ laptop sân); gateway chuyển /api/<service>/... vào service đó. */
export type Service = Exclude<Target, "venue">;

/** Tham số query của một lời gọi; null/undefined bị bỏ khi ghép URL. */
export type Query = Record<string, string | number | boolean | null | undefined>;

/** Tùy chọn thêm của một lời gọi service. */
export interface IServiceCallOptions {
  /** Route công khai: không gửi token. */
  anonymous?: boolean;
  /** Tham số query của request (POST cũng dùng được). */
  query?: Query;
}

/** Loại lỗi suy ra từ HTTP status theo hợp đồng lỗi của gateway; quyết định câu hiện cho người dùng và có thử lại không. */
export type ApiErrorKind =
  | "business" // 400, 409, 422… — hiện câu lỗi, không thử lại
  | "unauthorized" // 401 — thiếu token hoặc refresh thất bại
  | "forbidden" // 403 — đã đăng nhập nhưng vai trò không có quyền
  | "notFound" // 404
  | "rateLimited" // 429 — nginx limit_req, thử lại có jitter
  | "unavailable" // 503 — service hoặc phụ thuộc đang sập, circuit mở
  | "timeout" // 504 hoặc client chờ quá 10 giây
  | "network"; // không nhận được response

/** Request đi vào backend giả, giống một HTTP request đã ghi thành chữ. */
export interface IWireRequest {
  method: string;
  path: string;
  headers: Record<string, string>;
  body?: string;
}

/** Response backend giả trả về: status và body JSON dạng chữ (rỗng khi 204). */
export interface IWireResponse {
  status: number;
  body: string;
}

// Trường riêng của web thêm vào config request của axios (đọc ở adapter và interceptor trong src/lib/http).
declare module "axios" {
  interface AxiosRequestConfig {
    /** Đích của request; adapter dựa vào đây để chọn mạng thật hay backend giả. */
    target?: Target;
    /** Route công khai (login, refresh, trang công khai): không gắn token, không tự refresh khi 401. */
    skipAuth?: boolean;
    /** Đã gửi lại một lần sau khi refresh; 401 lần nữa thì trả lỗi luôn, tránh lặp vô hạn. */
    retriedAfterRefresh?: boolean;
    /** Access token đã gắn vào request; gặp 401 mà token hiện tại đã khác thì gửi lại luôn, không refresh thêm. */
    sentAccessToken?: string | null;
  }
}
