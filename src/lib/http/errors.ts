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
  VIDEO_NOT_FOUND: "Không tìm thấy video.",
  BANNER_NOT_FOUND: "Không tìm thấy banner (có thể đã bị xóa).",
  BANNER_INVALID_PERIOD: "Thời điểm thôi hiện phải sau thời điểm bắt đầu hiện.",
  YOUTUBE_VIDEO_NOT_FOUND: "YouTube không có video này hoặc video không cho nhúng. Kiểm tra lại link.",
  YOUTUBE_UNAVAILABLE: "Không kết nối được YouTube lúc này. Nhập tiêu đề thủ công hoặc thử lại sau.",
  UPLOAD_NOT_CONFIGURED: "Hệ thống chưa cấu hình kho lưu ảnh (Cloudinary). Liên hệ quản trị kỹ thuật.",
  ATHLETE_IN_USE: "VĐV đã có hồ sơ đăng ký giải nên không xóa được. Chuyển VĐV sang Ngừng hoạt động.",
  DISCIPLINE_CODE_EXISTS: "Mã loại hình đã tồn tại.",
  DISCIPLINE_IN_USE: "Loại hình còn nội dung đang dùng, hãy tắt thay vì xóa.",
  EVENT_NAME_EXISTS: "Đã có giải trùng tên.",
  EVENT_HAS_CATEGORIES: "Giải còn nội dung thi đấu, xóa các nội dung trước.",
  CATEGORY_NAME_EXISTS: "Trùng tên nội dung đã có trong giải.",
  CATEGORY_LOCKED: "Nội dung đã khóa danh sách, mở khóa trước khi thay đổi.",
  EVENT_ENDED: "Giải/event đã kết thúc, không thay đổi hay thêm trận được.",
  CATEGORY_TYPE_MISMATCH: "Nội dung này không đúng hình thức (cá nhân / đội) đang đăng ký.",
  ATHLETE_INACTIVE: "VĐV đang ngừng hoạt động, không đăng ký được.",
  GENDER_MISMATCH: "Giới tính VĐV không phù hợp với nội dung.",
  ATHLETE_DOB_REQUIRED: "VĐV chưa có ngày sinh. Bổ sung ngày sinh trước khi đăng ký.",
  AGE_OUT_OF_RANGE: "Tuổi VĐV (năm tổ chức giải trừ năm sinh) ngoài độ tuổi của nội dung.",
  TEAM_MEMBERS_INVALID: "Danh sách thành viên đội không hợp lệ.",
  TEAM_CLUB_MISMATCH: "Mọi thành viên đội phải thuộc cùng CLB.",
  ALREADY_REGISTERED: "VĐV đã đăng ký nội dung này trong giải.",
  REGISTRATION_STATUS_INVALID: "Hồ sơ đã đổi trạng thái, không làm được thao tác này. Tải lại trang để xem trạng thái mới.",
  REGISTRATION_IN_BRACKET: "Hồ sơ đã vào sơ đồ thi đấu nên không thay đổi được.",
  REGISTRATION_NOT_FOUND: "Không tìm thấy hồ sơ đăng ký.",
  REGISTRATION_IS_TEAM_MEMBER: "Đây là thành viên đội, thao tác trên hồ sơ của trưởng đội.",
  CATEGORY_IN_USE: "Nội dung còn hồ sơ đăng ký nên không xóa được.",
  // Sơ đồ, trận đấu, lịch thi đấu.
  NOT_ENOUGH_ENTRIES: "Cần ít nhất 2 VĐV đã duyệt để tạo sơ đồ.",
  TOO_MANY_ENTRIES: "Số VĐV vượt quá số lượng sơ đồ hỗ trợ.",
  INVALID_SLOTS: "Thứ tự xếp tay không hợp lệ: mỗi VĐV một ô và không có cặp nào hai ô Bye.",
  CATEGORY_NOT_LOCKED: "Khóa danh sách nội dung trước khi tạo sơ đồ.",
  CATEGORY_HAS_BRACKET: "Nội dung đã có sơ đồ nên không đổi được luật thi đấu hay mở khóa danh sách.",
  NOT_KNOCKOUT: "Chỉ nội dung loại trực tiếp mới xếp tay theo ô.",
  NOT_ROUND_ROBIN: "Chỉ nội dung vòng tròn mới đổi góc trận.",
  BRACKET_HAS_RESULTS: "Sơ đồ đã có trận đang hoặc đã đấu nên không bốc thăm lại được.",
  BRACKET_NOT_DRAFT: "Chỉ sửa được sơ đồ đang ở bản nháp.",
  BRACKET_NOT_FOUND: "Nội dung chưa có sơ đồ.",
  BRACKET_PUBLISHED: "Sơ đồ đã công khai. Bốc thăm lại để về bản nháp trước khi tạo mới.",
  BRACKET_SCHEDULED: "Sơ đồ đã có trận xếp vào sàn. Gỡ các trận khỏi lịch trước.",
  BRACKET_NOT_PUBLISHED: "Sơ đồ chưa công khai nên chưa ghi được kết quả.",
  MATCH_NOT_FOUND: "Không tìm thấy trận.",
  MATCH_IS_BYE: "Trận Bye không có kết quả.",
  MATCH_NOT_READY: "Trận chưa đủ hai VĐV, chưa ghi được kết quả.",
  MATCH_NOT_SWAPPABLE: "Chỉ đổi góc được các trận chưa diễn ra của nội dung này.",
  NEXT_MATCH_STARTED: "Trận kế tiếp đã bắt đầu nên không đổi được người thắng.",
  DAYS_INVALID: "Danh sách ngày thi đấu không hợp lệ.",
  SLOT_NOT_FOUND: "Không tìm thấy sàn. Tải lại trang rồi thử lại.",
  SLOT_DAY_INVALID: "Sàn thuộc ngày không có trong lịch.",
  SLOT_IN_USE: "Sàn còn trận trong lịch đã chốt nên không xóa hay đổi ngày được.",
  SLOT_STARTED: "Sàn đã bắt đầu thi đấu, chỉ được đổi tên.",
  MATCH_NOT_SCHEDULABLE: "Có trận chưa xếp lịch được (sơ đồ chưa công khai hoặc trận Bye).",
  MATCH_DUPLICATED_IN_BOARD: "Một trận bị xếp vào nhiều chỗ trên bảng sàn.",
  DAY_NOT_FOUND: "Không tìm thấy ngày thi đấu.",
  SCHEDULE_NOT_PUBLISHED: "Giải chưa chốt lịch thi đấu. Vào Xếp sàn → Chốt lịch trước khi cân võ sĩ.",
  EVENT_REFEREE_HAS_ASSIGNMENTS: "Trọng tài còn giữ ghế ở một trận, không gỡ khỏi giải được.",
  REFEREE_NOT_IN_EVENT: "Có trọng tài không thuộc giải này. Tải lại trang rồi thử lại.",
  REFEREE_BUSY: "Trọng tài đài này đang có ghế ở trận khác cùng giờ. Chọn người khác.",
  MATCH_NOT_PUBLISHED: "Trận chưa nằm trong lịch đã chốt.",
  MATCH_LOCKED: "Trận đã hoặc đang thi đấu, ghế được bảo vệ.",
  DRAW_POOL_TOO_SMALL: "Giải không đủ trọng tài rảnh để bốc thăm ba giám định (cần ít nhất 3 người ngoài trọng tài đài).",
  REGISTRATION_NOT_IN_DAY: "VĐV này không có trận trong ngày cân. Tải lại trang rồi thử lại.",
  DUPLICATE_ENTRY: "Một VĐV bị gửi trùng trong lần lưu cân.",
  WEIGH_COMMITTED: "Dòng cân đã chốt hoặc trận đã xong, không sửa được nữa.",
  QUEUE_POSITION_CONFLICT: "Thứ tự trận trên sàn bị trùng. Tải lại trang rồi thử lại.",
  ANNOUNCEMENT_NOT_FOUND: "Không tìm thấy thông báo.",
  ANNOUNCEMENT_EMPTY: "Cần ít nhất nội dung chữ hoặc một ảnh (ảnh chọn từ máy chưa tải lên được, hãy nhập nội dung chữ).",
  PUSH_REQUIRES_PUBLIC: "Chỉ gửi thông báo đẩy khi thông báo đang hiển thị và giải đang công khai.",
  ANNOUNCEMENT_ALREADY_PUSHED: "Thông báo này đã được gửi đẩy rồi.",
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
  // Scoring — laptop sân (scoring-venue).
  DESK_CODE_INVALID: "Mã bàn không đúng.",
  DESK_TOKEN_INVALID: "Phiên bàn đã hết hạn. Nhập lại mã bàn.",
  ANOTHER_MATCH_OPEN: "Bàn đang chấm dở một trận khác. Ghi kết quả hoặc bấm “Rời sàn” ở trận đó trước.",
  MATCH_NOT_OPENABLE: "Trận đã đấu, là trận Bye hoặc chưa đủ hai VĐV nên không vào chấm được.",
  MATCH_NOT_IN_DAY_PACKAGE: "Trận không có trong lịch venue đang giữ. Bấm “Tải lịch” ở màn Chọn sàn rồi thử lại.",
  MATCH_HAS_APPROVED_ROUNDS: "Trận đã duyệt hiệp nên không rời sàn được. Chấm hết trận rồi ghi kết quả.",
  OUTBOX_PENDING: "Còn thao tác chưa đồng bộ lên hệ thống. Chờ “Đã đồng bộ” rồi tải lịch lại.",
  OUTBOX_STOPPED: "Một thao tác bị hệ thống từ chối nên việc đồng bộ đang dừng. Bấm “Gửi lại” hoặc báo kỹ thuật bỏ thao tác đó.",
  EVENT_SWITCH_IN_PROGRESS: "Đang tải lịch, đợi xong rồi thử lại.",
  EVENT_HAS_NO_PUBLISHED_DAY: "Giải chưa công bố lịch ngày nào.",
  SCHEDULE_UNREACHABLE: "Không tải được lịch từ hệ thống. Kiểm tra Internet rồi thử lại.",
  NO_MATCH_OPEN: "Laptop chưa mở trận nào. Vào chấm một trận trước.",
  CLOCK_RUNNING: "Đồng hồ đang chạy. Tạm dừng trước rồi làm lại.",
  CLOCK_STOPPED: "Đồng hồ hiệp đã hết giờ.",
  COMMAND_INVALID: "Lệnh không hợp lệ.",
  VENUE_ERROR: "Laptop sân gặp lỗi khi ghi dữ liệu. Thử lại.",
  VENUE_TIMEOUT: "Laptop sân không phản hồi. Kiểm tra venue còn chạy rồi thử lại.",
  STALE_COMMAND: "Đồng hồ vừa đổi hiệp hoặc trận. Xem lại màn hình rồi bấm lại.",
  PIN_INVALID: "PIN không đúng, đã dùng hoặc đã hết hạn. Xin trọng tài chính cấp PIN mới.",
  PENDING_NOT_FOUND: "Yêu cầu ghép đã hết hạn hoặc đã được xử lý.",
  JUDGE_NOT_SEATED: "Máy này không còn ngồi ghế giám định. Ghép lại bằng PIN mới.",
  SEAT_TAKEN: "Ghế này đang có giám định. Gỡ người đang ngồi trước rồi duyệt lại.",
  JUDGE_SESSION_INVALID: "Phiên giám định đã hết. Ghép lại bằng PIN mới.",
  ROUND_STALE: "Hiệp trên máy đã cũ, bấm Làm mới để sang hiệp mới.",
  SHEET_SUBMITTED: "Phiếu điểm đã gửi, không sửa được. Mở lại phiếu để sửa.",
  SHEET_APPROVED: "Phiếu điểm hiệp này đã được duyệt, không sửa được.",
  SHEET_NOT_SUBMITTED: "Phiếu chưa gửi nên không cần mở lại.",
  MATCH_ENDED: "Trận đã có kết quả, không chấm hay chỉnh đồng hồ được nữa.",
  ROUND_NOT_CURRENT: "Chỉ duyệt được hiệp đang chấm.",
  ROUND_APPROVED: "Hiệp này đã duyệt. Muốn đổi điểm thì bấm vào ô điểm để sửa.",
  ROUND_NOT_APPROVED: "Hiệp này chưa duyệt.",
  SEAT_NOT_APPROVED: "Ghế này không có điểm được duyệt ở hiệp này.",
  NO_JUDGES: "Chưa có giám định nào ngồi ghế.",
  OT_ALREADY_USED: "Trận đã có hiệp phụ, chỉ được tạo một lần.",
  ROUNDS_NOT_APPROVED: "Duyệt xong hiệp chính cuối rồi mới tạo hiệp phụ.",
  ROUNDS_APPROVED: "Đã duyệt điểm hiệp nào đó nên không đặt lại toàn trận được.",
  OT_CONFIRM_REQUIRED: "Trận chưa hòa.",
  MATCH_NOT_ENDED: "Trận chưa có kết quả. Ghi kết quả trận rồi mới sang trận kế.",
};

/** Câu hiện cho người dùng theo mã lỗi (lệnh socket của venue không đi qua axios); mã lạ → câu mặc định. */
export const messageForCode = (code: string) => MESSAGE_BY_CODE[code] ?? FALLBACK.business;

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
