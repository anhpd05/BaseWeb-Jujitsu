import axios, {
  AxiosError,
  type AxiosAdapter,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
  type Method,
} from "axios";
import { clearDeskToken, getDeskToken, VENUE_URL } from "@/lib/venue-mode";
import { setSession } from "@/store/session";
import type {
  IServiceCallOptions,
  IWireRequest,
  Query,
  Service,
  Target,
} from "@/types/gateway.http";
import type { IAccessTokenResponse } from "@/types/identity.auth";
import { ApiError, toApiError } from "./errors";

// Axios tự cấu hình, dùng chung cả web: mọi request đi qua đây tới API Gateway (/api/<service>/...) hoặc laptop sân.
// Thứ tự trong file: cấu hình → access token → adapter (BE thật hay mock) → instance → xác thực → client từng service.

// Cấu hình (Next nhúng NEXT_PUBLIC_* lúc build; không đặt gì thì mọi request trả lời bằng mock)

// Gốc URL của API Gateway; rỗng nghĩa là gọi cùng origin với trang (dev đi qua Next rewrites).
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";
// Thời gian chờ tối đa của một request, bằng mức cắt 10 giây của gateway.
const REQUEST_TIMEOUT_MS = 10_000;

// Các mục của NEXT_PUBLIC_REAL_SERVICES, cách nhau dấu phẩy. "identity" = cả service đi BE thật; "competition/admin" =
// chỉ đường dẫn /admin… của competition đi BE thật, phần còn lại vẫn mock (khi BE mới làm xong một phần service).
const REAL_SERVICE_ENTRIES = (process.env.NEXT_PUBLIC_REAL_SERVICES ?? "")
  .split(",")
  .map((entry) => entry.trim())
  .filter(Boolean);

// Đích có cả service đi BE thật (mục không có dấu "/").
const REAL_TARGETS = new Set(
  REAL_SERVICE_ENTRIES.filter((entry) => !entry.includes("/")),
);

// Đích → các tiền tố đường dẫn đi BE thật, vd. competition → ["/admin"] (mục dạng "service/đường-dẫn").
const REAL_PATH_PREFIXES = new Map<string, string[]>();
for (const entry of REAL_SERVICE_ENTRIES.filter((item) => item.includes("/"))) {
  const slashIndex = entry.indexOf("/");
  const target = entry.slice(0, slashIndex);
  REAL_PATH_PREFIXES.set(target, [
    ...(REAL_PATH_PREFIXES.get(target) ?? []),
    entry.slice(slashIndex),
  ]);
}

// Cho biết CẢ đích này đi mạng thật (true) hay không; đích chỉ có vài đường dẫn thật vẫn trả false.
export const isRealTarget = (target: Target) => REAL_TARGETS.has(target);

// Đường dẫn đã bỏ mock, luôn đi BE thật bất kể NEXT_PUBLIC_REAL_SERVICES: CLB, VĐV, giải, loại hình, hạng mục của
// competition (/admin/...) và các route công khai giải, hạng mục, lịch thi đấu, kết quả, sơ đồ (BE-Jujitsu/Docs/api-competition.md); sản
// phẩm, đơn hàng của commerce (/admin/..., BE-Jujitsu/Docs/api-commerce.md); tra phiếu điểm của scoring (/admin/...,
// BE-Jujitsu/Docs/api-scoring.md). Trừ /admin/pro: DB chung chưa chạy migration
// nhánh PRO nên vẫn mock; bật BE thật bằng NEXT_PUBLIC_REAL_SERVICES=competition/admin/pro.
const ALWAYS_REAL_PATHS: Record<string, RegExp> = {
  competition: /^\/(admin(?!\/pro(\/|$))(\/|$)|public\/events(\/\d+(\/categories|\/schedule|\/results|\/announcements)?)?$|public\/videos(\/[^/]+\/view)?$|public\/banners$|public\/categories\/\d+\/bracket$)/,
  commerce: /^\/admin(\/|$)/,
  scoring: /^\/admin(\/|$)/,
};

// Cho biết một request đi mạng thật không: đường dẫn đã bỏ mock, cả đích là thật, hoặc đường dẫn (tính từ
// /api/<service>) khớp một tiền tố đã khai. So cả đoạn: "/admin" khớp "/admin" và "/admin/clubs/5", không khớp
// "/administrator".
function isRealRequest(target: Target, servicePath: string): boolean {
  if (ALWAYS_REAL_PATHS[target]?.test(servicePath)) return true;
  if (REAL_TARGETS.has(target)) return true;
  return (REAL_PATH_PREFIXES.get(target) ?? []).some(
    (prefix) => servicePath === prefix || servicePath.startsWith(`${prefix}/`),
  );
}

// Đường dẫn của request tính từ /api/<service> (vd. "/api/competition/admin/clubs" → "/admin/clubs"); query nằm ở
// params nên không có trong url.
function toServicePath(config: InternalAxiosRequestConfig): string {
  const url = config.url ?? "";
  const servicePrefix = `/api/${config.target}`;
  return url.startsWith(servicePrefix) ? url.slice(servicePrefix.length) : url;
}

// ── Access token admin: bản trong bộ nhớ (luôn có, kể cả khi cookie quá dài bị từ chối) + cookie vijj_admin_at để F5
// không phải làm mới. JS tự ghi cookie nên không đặt được HttpOnly; refresh token là cookie HttpOnly do identity đặt. ──

const ACCESS_TOKEN_COOKIE = "vijj_admin_at";
// Cookie hết hạn sớm hơn token chừng này giây, để không gửi token sắp hết hạn rồi bị gateway trả 401.
const EXPIRY_MARGIN_SECONDS = 30;

let memoryAccessToken: string | null = null;

// Đọc giá trị cookie access token; null khi không có, đang chạy trên server, hoặc giá trị hỏng.
function readAccessTokenCookie(): string | null {
  if (typeof document === "undefined") return null;
  const cookiePrefix = `${ACCESS_TOKEN_COOKIE}=`;
  const cookieEntry = document.cookie
    .split("; ")
    .find((part) => part.startsWith(cookiePrefix));
  if (!cookieEntry) return null;
  try {
    return decodeURIComponent(cookieEntry.slice(cookiePrefix.length)) || null;
  } catch {
    return null;
  }
}

// Xóa cookie access token (bản trong bộ nhớ giữ nguyên).
function expireAccessTokenCookie() {
  document.cookie = `${ACCESS_TOKEN_COOKIE}=; Max-Age=0; Path=/; SameSite=Strict`;
}

// Ghi access token mới sau khi đăng nhập hoặc làm mới; expiresInSeconds là expires_in của identity.
// Trình duyệt không lưu được cookie (token quá dài) thì tab vẫn chạy bằng bản trong bộ nhớ, F5 thì làm mới.
export function saveAccessToken(accessToken: string, expiresInSeconds: number) {
  memoryAccessToken = accessToken;
  const maxAgeSeconds = Math.max(expiresInSeconds - EXPIRY_MARGIN_SECONDS, 0);
  const secureFlag = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${ACCESS_TOKEN_COOKIE}=${encodeURIComponent(accessToken)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Strict${secureFlag}`;
  // Cookie mới bị từ chối thì cookie cũ (có thể của tài khoản trước) vẫn còn: xóa đi để F5 làm mới bằng phiên hiện tại.
  if (readAccessTokenCookie() !== accessToken) expireAccessTokenCookie();
}

// Cho biết trình duyệt có đang giữ cookie access token không: proxy của Next chỉ thấy cookie, không thấy bản trong bộ
// nhớ tab, nên thiếu cookie thì mọi lần mở trang nội bộ đều bị đẩy về /login.
export const hasAccessTokenCookie = () => readAccessTokenCookie() !== null;

// Đọc access token để gắn header Authorization: ưu tiên bản trong bộ nhớ, không có thì đọc cookie (vừa F5).
function readAccessToken(): string | null {
  return memoryAccessToken ?? readAccessTokenCookie();
}

// Xóa cả hai bản khi đăng xuất hoặc refresh token hết hiệu lực.
function clearAccessToken() {
  memoryAccessToken = null;
  if (typeof document !== "undefined") expireAccessTokenCookie();
}

// ── Adapter: đích có trong NEXT_PUBLIC_REAL_SERVICES thì đi mạng, còn lại vào backend giả src/mocks ──

// Trả lời bằng backend giả. Request và response đi qua dạng chữ như mạng thật; body để nguyên chữ để axios tự parse
// JSON đúng một lần (giống adapter mạng).
async function mockAdapter(
  config: InternalAxiosRequestConfig,
): Promise<AxiosResponse> {
  // Import động: build không dùng mock thì code mock không bị tải về trình duyệt.
  const { handle } = await import("@/mocks/server");
  const authorization = config.headers.get("Authorization");
  const headers: Record<string, string> =
    typeof authorization === "string" ? { Authorization: authorization } : {};
  const signal =
    config.signal instanceof AbortSignal
      ? config.signal
      : new AbortController().signal;
  const request: IWireRequest = {
    method: (config.method ?? "get").toUpperCase(),
    path: axios.getUri(config),
    headers,
    body: typeof config.data === "string" ? config.data : undefined,
  };
  const wire = await handle(
    config.target === "venue" ? "venue" : "gateway",
    request,
    signal,
  );
  const response: AxiosResponse = {
    data: wire.body,
    status: wire.status,
    statusText: String(wire.status),
    headers: {},
    config,
    request: null,
  };
  // Làm giống adapter thật: status ngoài validateStatus (mặc định 2xx) thì ném AxiosError kèm response.
  if (config.validateStatus && !config.validateStatus(wire.status)) {
    const code =
      wire.status >= 500
        ? AxiosError.ERR_BAD_RESPONSE
        : AxiosError.ERR_BAD_REQUEST;
    throw new AxiosError(
      `Request failed with status code ${wire.status}`,
      code,
      config,
      null,
      response,
    );
  }
  return response;
}

// Chọn mạng thật hay backend giả cho từng request. Lấy adapter XHR ngay lúc cần: trên server (prerender) không có
// XMLHttpRequest, gọi sớm ở đầu module sẽ lỗi.
const selectAdapter: AxiosAdapter = (config) =>
  config.target && isRealRequest(config.target, toServicePath(config))
    ? axios.getAdapter("xhr")(config)
    : mockAdapter(config);

// ── Instance ──

// Instance gọi API Gateway: gửi kèm cookie (refresh token của admin) khi khác origin.
const gatewayHttp: AxiosInstance = axios.create({
  baseURL: API_URL,
  timeout: REQUEST_TIMEOUT_MS,
  transitional: { clarifyTimeoutError: true },
  withCredentials: true,
  headers: { Accept: "application/json" },
  adapter: selectAdapter,
});

// Instance gọi laptop sân: không token, không cookie.
const venueHttp: AxiosInstance = axios.create({
  baseURL: VENUE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  transitional: { clarifyTimeoutError: true },
  headers: { Accept: "application/json" },
  adapter: selectAdapter,
});

// ── Xác thực: gắn Bearer; gặp 401 thì làm mới token một lần rồi gửi lại ──

// Refresh token nằm trong cookie HttpOnly do identity đặt; trình duyệt tự gửi nên request không có body.
const ADMIN_REFRESH_PATH = "/api/identity/admin/auth/refresh";

let refreshInFlight: Promise<boolean> | null = null;

// Xóa access token và phiên của tab (đăng xuất, hoặc refresh token hết hiệu lực).
export function endLocalSession() {
  clearAccessToken();
  setSession(null);
}

// Làm mới access token; nhiều request cùng gặp 401 chờ chung một lần làm mới. /login cũng gọi khi phiên còn trong bộ
// nhớ mà cookie đã hết hạn. Trả false và xóa phiên khi identity trả 401 (phải đăng nhập lại); lỗi khác (503, timeout,
// mất mạng) thì ném ApiError.
export function refreshAccessToken(): Promise<boolean> {
  refreshInFlight ??= gatewayHttp
    .post<IAccessTokenResponse>(ADMIN_REFRESH_PATH, undefined, {
      target: "identity",
      skipAuth: true,
    })
    .then((response) => {
      saveAccessToken(response.data.access_token, response.data.expires_in);
      return true;
    })
    .catch((error: unknown) => {
      if (error instanceof ApiError && error.kind === "unauthorized") {
        endLocalSession();
        return false;
      }
      throw error;
    })
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

// Gắn access token vào mọi request cần đăng nhập; route công khai thì xóa header để gateway không kiểm token cũ.
gatewayHttp.interceptors.request.use((config) => {
  const accessToken = config.skipAuth ? null : readAccessToken();
  config.sentAccessToken = accessToken;
  if (accessToken) config.headers.set("Authorization", `Bearer ${accessToken}`);
  else config.headers.delete("Authorization");
  return config;
});

let permissionDeniedHandler: (() => void) | null = null;
let lastPermissionReloadAt = 0;
const PERMISSION_RELOAD_GAP_MS = 5_000;

// api/identity/auth.ts đăng ký hàm tải lại hồ sơ; lib http không import ngược api (tránh vòng import).
export function setPermissionDeniedHandler(handler: () => void) {
  permissionDeniedHandler = handler;
}

// API trả 403 PERMISSION_DENIED: quyền có thể vừa đổi; tải lại /admin/me tối đa 1 lần mỗi 5 giây.
function notifyPermissionDenied() {
  const now = Date.now();
  if (!permissionDeniedHandler || now - lastPermissionReloadAt < PERMISSION_RELOAD_GAP_MS) return;
  lastPermissionReloadAt = now;
  permissionDeniedHandler();
}

// Gặp 401 ở route cần đăng nhập: token đã được request khác làm mới thì gửi lại luôn; chưa thì làm mới một lần rồi gửi
// lại. Lỗi còn lại đổi sang ApiError.
gatewayHttp.interceptors.response.use(undefined, async (error: unknown) => {
  const config = error instanceof AxiosError ? error.config : undefined;
  const isExpiredToken =
    error instanceof AxiosError && error.response?.status === 401;
  if (
    config &&
    isExpiredToken &&
    !config.skipAuth &&
    !config.retriedAfterRefresh
  ) {
    const latestAccessToken = readAccessToken();
    const alreadyRenewed =
      latestAccessToken !== null &&
      latestAccessToken !== config.sentAccessToken;
    if (alreadyRenewed || (await refreshAccessToken())) {
      return gatewayHttp.request({ ...config, retriedAfterRefresh: true });
    }
  }
  const apiError = toApiError(error);
  if (apiError.status === 403 && apiError.code === "PERMISSION_DENIED" && !config?.skipAuth) notifyPermissionDenied();
  throw apiError;
});

// Laptop sân: gắn token bàn trọng tài chính (nếu tab đã nhập mã bàn); venue trả 401 DESK_TOKEN_INVALID thì xoá token để
// AuthProvider đưa về /login nhập lại mã bàn. Lỗi nào cũng đổi sang ApiError.
venueHttp.interceptors.request.use((config) => {
  const deskToken = getDeskToken();
  if (deskToken) config.headers.set("x-desk-token", deskToken);
  return config;
});
venueHttp.interceptors.response.use(undefined, (error: unknown) => {
  const apiError = toApiError(error);
  if (apiError.code === "DESK_TOKEN_INVALID") clearDeskToken(sentDeskToken(error));
  throw apiError;
});

// Token bàn mà request bị từ chối đã gửi (để chỉ xoá đúng token đó).
function sentDeskToken(error: unknown): string | undefined {
  const sent = error instanceof AxiosError ? error.config?.headers.get("x-desk-token") : undefined;
  return typeof sent === "string" ? sent : undefined;
}

// ── Client mà src/api/<service>/*.ts dùng ──

// Bỏ tham số null/undefined khỏi query trước khi axios ghép query string.
function toParams(query?: Query) {
  return Object.fromEntries(
    Object.entries(query ?? {}).filter(
      ([, value]) => value !== undefined && value !== null,
    ),
  );
}

// Client của một service sau gateway: competition.get("/events") → GET /api/competition/events, trả thẳng dữ liệu.
export function serviceClient(service: Service) {
  // Gửi một request tới service và trả thẳng phần dữ liệu của response.
  const send = <T>(
    method: Method,
    path: string,
    body?: unknown,
    options?: IServiceCallOptions,
  ) =>
    gatewayHttp
      .request<T>({
        method,
        url: `/api/${service}${path}`,
        data: body,
        params: toParams(options?.query),
        target: service,
        skipAuth: options?.anonymous,
      })
      .then((response) => response.data);
  return {
    get: <T>(
      path: string,
      query?: Query,
      options?: Omit<IServiceCallOptions, "query">,
    ) => send<T>("GET", path, undefined, { ...options, query }),
    post: <T = void>(
      path: string,
      body?: unknown,
      options?: IServiceCallOptions,
    ) => send<T>("POST", path, body, options),
    put: <T = void>(path: string, body?: unknown) => send<T>("PUT", path, body),
    patch: <T = void>(path: string, body?: unknown) =>
      send<T>("PATCH", path, body),
    del: <T = void>(path: string, body?: unknown) =>
      send<T>("DELETE", path, body),
  };
}

// Client của laptop sân (kênh tablet ↔ laptop qua LAN, không đi qua gateway).
export const venueClient = {
  get: <T>(path: string, query?: Query) =>
    venueHttp
      .get<T>(path, { params: toParams(query), target: "venue" })
      .then((response) => response.data),
  post: <T = void>(path: string, body?: unknown) =>
    venueHttp
      .post<T>(path, body, { target: "venue" })
      .then((response) => response.data),
};

// Client của từng service sau gateway, dùng chung trong src/api/<service>/*.ts.
export const identity = serviceClient("identity");
export const competition = serviceClient("competition");
export const commerce = serviceClient("commerce");
export const scoring = serviceClient("scoring");
