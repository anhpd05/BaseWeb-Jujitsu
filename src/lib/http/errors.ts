import { AxiosError } from "axios";
import type { ApiErrorKind } from "@/types/gateway.http";

// Hợp đồng lỗi giữa API Gateway và web (báo cáo kiến trúc, mục 3.2): vi phạm luật nghiệp vụ trả 4xx kèm mã và không
// bao giờ thử lại; 503 = phụ thuộc không sẵn sàng / circuit mở, 504 = chờ quá lâu, 429 = nginx giới hạn tần suất.

const KIND_BY_STATUS: Record<number, ApiErrorKind> = {
  401: "unauthorized",
  403: "forbidden",
  404: "notFound",
  429: "rateLimited",
  503: "unavailable",
  504: "timeout",
};

/** Mọi lỗi của một lời gọi API; `message` là câu tiếng Việt hiện thẳng cho người dùng được. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;

  constructor(
    message: string,
    readonly status = 0,
    /** Mã lỗi nghiệp vụ của service, vd. "CATEGORY_LOCKED". */
    readonly code?: string,
  ) {
    super(message);
    this.name = "ApiError";
    this.kind = status === 0 ? "network" : (KIND_BY_STATUS[status] ?? (status >= 500 ? "unavailable" : "business"));
  }

  /** Lỗi hạ tầng có thể khỏi nếu thử lại; lỗi nghiệp vụ thì không bao giờ. */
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

// Mã lỗi mà identity, competition và gateway trả về → câu hiện cho người dùng.
// Danh sách mã của competition: BE-Jujitsu/Docs/api-competition.md mục 6.
const MESSAGE_BY_CODE: Record<string, string> = {
  INVALID_CREDENTIALS: "Sai email hoặc mật khẩu.",
  LOGIN_LOCKED: "Sai quá nhiều lần. Vui lòng thử lại sau ít phút.",
  INVALID_REFRESH_TOKEN: "Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.",
  AUTH_UNAVAILABLE: "Hệ thống đăng nhập tạm thời không sẵn sàng, thử lại sau.",
  UNAUTHORIZED: "Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.",
  FORBIDDEN: "Tài khoản không có quyền thực hiện thao tác này.",
  PERMISSION_DENIED: "Tài khoản không có quyền thực hiện thao tác này.",
  INVALID_ID: "Mã không hợp lệ.",
  EMPTY_UPDATE: "Chưa có thay đổi nào để lưu.",
  REGISTRATION_WINDOW_INVALID: "Thời điểm đóng đăng ký phải sau thời điểm mở.",
  AGE_RANGE_INVALID: "Tuổi tối thiểu không được lớn hơn tuổi tối đa.",
  DISCIPLINE_INACTIVE: "Loại hình này đang tắt, chọn loại hình khác.",
  CLUB_NOT_FOUND: "Không tìm thấy CLB.",
  ATHLETE_NOT_FOUND: "Không tìm thấy VĐV.",
  DISCIPLINE_NOT_FOUND: "Không tìm thấy loại hình.",
  EVENT_NOT_FOUND: "Không tìm thấy giải.",
  CATEGORY_NOT_FOUND: "Không tìm thấy nội dung.",
  CLUB_SHORT_NAME_EXISTS: "Tên viết tắt đã có CLB khác dùng.",
  CLUB_IN_USE: "CLB còn hồ sơ VĐV nên không xóa được.",
  REFEREE_NOT_FOUND: "Không tìm thấy hồ sơ trọng tài.",
  EVENT_REFEREE_NOT_FOUND: "Không tìm thấy trọng tài trong giải.",
  REFEREE_IN_USE: "Trọng tài đang nằm trong giải chưa kết thúc nên không xóa hồ sơ được. Gỡ khỏi giải trước.",
  REFEREE_NO_CLUB: "Hồ sơ trọng tài chưa có đơn vị. Gán đơn vị gốc trước.",
  VIDEO_NOT_FOUND: "Không tìm thấy video.",
  YOUTUBE_VIDEO_NOT_FOUND: "YouTube không có video này hoặc video không cho nhúng. Kiểm tra lại link.",
  YOUTUBE_UNAVAILABLE: "Không kết nối được YouTube lúc này. Nhập tiêu đề thủ công hoặc thử lại sau.",
  ATHLETE_IN_USE: "VĐV đã có hồ sơ đăng ký giải nên không xóa được. Chuyển VĐV sang Ngừng hoạt động.",
  DISCIPLINE_CODE_EXISTS: "Mã loại hình đã tồn tại.",
  DISCIPLINE_IN_USE: "Loại hình còn nội dung đang dùng, hãy tắt thay vì xóa.",
  EVENT_NAME_EXISTS: "Đã có giải trùng tên.",
  EVENT_HAS_CATEGORIES: "Giải còn nội dung thi đấu, xóa các nội dung trước.",
  CATEGORY_NAME_EXISTS: "Trùng tên nội dung đã có trong giải.",
  CATEGORY_LOCKED: "Nội dung đã khóa danh sách, mở khóa trước khi đổi loại hình.",
  ROLE_CODE_EXISTS: "Mã vai trò đã tồn tại (kể cả vai trò đã xóa).",
  ROLE_NOT_FOUND: "Không tìm thấy vai trò.",
  ROLE_SYSTEM_LOCKED: "Vai trò hệ thống không đổi tên, không xóa được; vai trò quản trị cao nhất không sửa quyền.",
  ROLE_IN_USE: "Còn tài khoản giữ vai trò này. Chuyển họ sang vai trò khác trước khi xóa.",
  PERMISSION_NOT_FOUND: "Có quyền không còn trong danh mục. Tải lại trang rồi thử lại.",
  PERMISSION_DEPENDENCY_MISSING: "Thiếu quyền phụ thuộc (ví dụ quyền sửa cần quyền xem). Bật đủ rồi lưu lại.",
  EMAIL_EXISTS: "Email đã được dùng.",
  ADMIN_NOT_FOUND: "Không tìm thấy tài khoản.",
  CANNOT_MODIFY_SELF: "Không tự đổi vai trò hay khóa tài khoản đang đăng nhập.",
  SUPER_ADMIN_LOCKED: "Không sửa tài khoản quản trị cao nhất.",
  SUPER_ADMIN_NOT_ASSIGNABLE: "Không gán vai trò quản trị cao nhất cho tài khoản khác.",
  // Competition — nhánh PRO.
  PRO_LEAGUE_NOT_FOUND: "Không tìm thấy hệ thống giải.",
  PRO_EVENT_NOT_FOUND: "Không tìm thấy event.",
  PRO_FIGHTER_NOT_FOUND: "Không tìm thấy võ sĩ.",
  PRO_BOUT_NOT_FOUND: "Không tìm thấy trận.",
  PRO_RANK_TABLE_NOT_FOUND: "Không tìm thấy bảng xếp hạng.",
  PRO_RANK_ROW_NOT_FOUND: "Không tìm thấy dòng xếp hạng.",
  LEAGUE_IN_USE: "Hệ thống còn event PRO — chuyển hoặc xóa các event trước.",
  FIGHTER_IN_USE: "Võ sĩ đang có trên thẻ đấu — gỡ khỏi các trận trước.",
  EVENT_HAS_RESULTS: "Event đã có kết quả trận — không xóa được. Đặt trạng thái Đã kết thúc.",
  EVENT_ENDED: "Event đã kết thúc — không thêm trận.",
  SAME_FIGHTER: "Chọn hai võ sĩ khác nhau.",
  FIGHTER_ALREADY_ON_CARD: "Một võ sĩ đã có trận khác trong event này.",
  BOUT_HAS_RESULT: "Trận đã có kết quả — xóa kết quả trước.",
  DRAW_MISMATCH: "Kết quả hòa phải đi với hình thức Hòa.",
  RESULT_INCOMPLETE: "Chọn cả bên thắng và hình thức thắng.",
  RESULT_COUNTED: "Kết quả đã được tính vào bảng xếp hạng — không xóa được.",
  RECORD_BELOW_CARD: "Thành tích không được thấp hơn số trận đã ghi trên thẻ đấu.",
  ROW_EXISTS: "Võ sĩ đã có trong bảng.",
  RANK_TABLE_CODE_EXISTS: "Mã bảng đã có, chọn mã khác.",
  // Identity — nhiệm vụ & Xu.
  MISSION_NOT_FOUND: "Không tìm thấy nhiệm vụ.",
  MISSION_CODE_EXISTS: "Mã nhiệm vụ đã có, chọn mã khác.",
  MISSION_IN_USE: "Đã có fan nhận thưởng nhiệm vụ này — tắt nhiệm vụ thay vì xóa.",
  // Commerce — cửa hàng (BE-Jujitsu/Docs/api-commerce.md mục 7).
  PRODUCT_NOT_FOUND: "Không tìm thấy sản phẩm.",
  VARIANT_NOT_FOUND: "Không tìm thấy biến thể.",
  ORDER_NOT_FOUND: "Không tìm thấy đơn hàng.",
  VARIANT_NAME_DUPLICATE: "Có hai biến thể trùng tên. Đặt tên khác nhau rồi tạo lại.",
  VARIANT_NAME_EXISTS: "Sản phẩm đã có biến thể trùng tên.",
  VARIANT_SOLD: "Biến thể đã bán nên không xóa được. Tắt “Đang bán” thay vì xóa.",
  PRODUCT_HAS_SALES: "Sản phẩm đã bán nên không xóa được. Chuyển sang ngừng bán.",
  VARIANT_NOT_FOR_SALE: "Biến thể hoặc sản phẩm đang ngừng bán.",
  OUT_OF_STOCK: "Không đủ hàng trong kho.",
  ORDER_STATUS_INVALID: "Đơn đã đổi trạng thái, không làm được thao tác này. Tải lại trang để xem trạng thái mới.",
  ORDER_PAYMENT_EXPIRED: "Đơn đã quá hạn thanh toán.",
  CANCEL_REASON_REQUIRED: "Nhập lý do hủy đơn.",
  REFUND_NOTE_REQUIRED: "Nhập mã giao dịch chuyển khoản hoàn tiền.",
};

// Chuỗi viết hoa có gạch dưới như "INVALID_CREDENTIALS" là mã lỗi, không phải câu cho người đọc.
const ERROR_CODE_PATTERN = /^[A-Z][A-Z0-9_]+$/;

// Dựng ApiError từ response không phải 2xx. Nest đặt mã lỗi trong `message`; mock và gateway gửi `code` riêng
// kèm `message` là câu tiếng Việt; lỗi validate có `message` là mảng nên dùng câu mặc định.
function errorFromResponse(status: number, body: unknown): ApiError {
  const { message, code, error } = (body !== null && typeof body === "object" ? body : {}) as { message?: unknown; code?: unknown; error?: unknown };
  const textMessage = typeof message === "string" ? message : undefined;
  const messageIsCode = textMessage !== undefined && ERROR_CODE_PATTERN.test(textMessage);
  const errorCode = typeof code === "string" ? code : messageIsCode ? textMessage : undefined;
  // Body mặc định của Nest ({ message, error, statusCode }) chứa câu tiếng Anh nội bộ như "Cannot POST /api/...":
  // không hiện cho người dùng. Mock và gateway không có `error` nên câu tiếng Việt của chúng vẫn được giữ.
  const isNestDefaultBody = typeof error === "string" && typeof code !== "string";
  const kind = new ApiError("", status).kind;
  let readableMessage = FALLBACK[kind];
  if (errorCode && MESSAGE_BY_CODE[errorCode]) readableMessage = MESSAGE_BY_CODE[errorCode];
  else if (textMessage && !messageIsCode && !isNestDefaultBody) readableMessage = textMessage;
  return new ApiError(readableMessage, status, errorCode);
}

const networkError = () => new ApiError(FALLBACK.network, 0);
const timeoutError = () => new ApiError(FALLBACK.timeout, 504);

// Đổi lỗi của axios (hoặc lỗi bất kỳ) sang ApiError mà hook, toast và luật retry đang dùng.
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof AxiosError) {
    if (error.response) return errorFromResponse(error.response.status, error.response.data);
    // clarifyTimeoutError tách timeout (ETIMEDOUT) khỏi request bị hủy (ECONNABORTED); bị hủy thì coi là lỗi mạng.
    if (error.code === AxiosError.ETIMEDOUT) return timeoutError();
  }
  return networkError();
}

// Luật thử lại của web. Gateway không bao giờ thử lại và service tự thử lại lời gọi của mình (mục 3.2: "chỉ retry ở
// một tầng"), nên trình duyệt chỉ thử lại lệnh đọc bị lỗi hạ tầng.

const MAX_RETRIES = 2;

/** `retry` của React Query cho lệnh đọc: chỉ 429 / 503 / 504 / mất mạng, tối đa 2 lần; lỗi nghiệp vụ dừng ngay. */
export function shouldRetry(failureCount: number, error: unknown) {
  return error instanceof ApiError && error.retriable && failureCount < MAX_RETRIES;
}

/** Chờ tăng dần 200 ms → 400 ms có jitter đầy đủ, để các client bị nginx chặn (429) không cùng thử lại một lúc. */
export const retryDelay = (attempt: number) => Math.round(200 * 2 ** attempt * (0.5 + Math.random()));
