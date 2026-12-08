// Kiểu của đăng nhập tài khoản nội bộ: hợp đồng API admin của identity và phiên mà web dựng từ đó.

/** Role hệ thống của tài khoản nội bộ; role tùy biến do SUPER_ADMIN tạo là chuỗi khác. */
export type InternalRole = "SUPER_ADMIN" | "ADMIN" | "STAFF" | "HEAD_REFEREE";

/** Body identity trả khi đăng nhập hoặc làm mới token admin (POST /admin/auth/login, /admin/auth/refresh). */
export interface IAccessTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

/** Một quyền của admin trong hồ sơ /admin/me (SUPER_ADMIN nhận danh sách rỗng). */
export interface IAdminPermissionView {
  id: number;
  code: string;
  app_service: string;
  module: string;
  method: string;
  path: string;
  name: string;
}

/** Hồ sơ admin do GET /api/identity/admin/me trả về. */
export interface IAdminProfileResponse {
  id: string;
  email: string;
  full_name: string;
  status: string;
  role: string;
  permissions: IAdminPermissionView[];
}

/** Tài khoản đang đăng nhập, web dựng từ hồ sơ admin của identity. */
export interface ISessionUser {
  id: string;
  email: string;
  fullName: string;
  roles: string[];
  /** Code quyền (vd. "USERS_LIST") từ /admin/me; SUPER_ADMIN có [] nhưng qua mọi kiểm quyền. */
  permissions: string[];
}

/** Phiên đăng nhập hiện tại của tab. */
export interface ISession {
  user: ISessionUser;
}

/** State của store phiên (src/store/session.ts): undefined = chưa biết (đang khôi phục sau F5), null = chưa đăng nhập. */
export interface ISessionState {
  session: ISession | null | undefined;
  /** Phiên kết thúc vì người dùng bấm Thoát (không phải hết hạn): về /login trơn, không giữ trang cũ trong next. */
  endedByUser: boolean;
}

/** Giá trị AuthContext cấp cho mọi màn trong một khu; TArea là kiểu tên khu (Role của src/lib/navigation). */
export interface IAuthContextValue<TArea extends string = string> {
  /** Khu đang dùng, vd. "btc" hoặc "admin". */
  area: TArea;
  /** Tài khoản đang đăng nhập; null ở khu không cần tài khoản (giám định vào bằng PIN). */
  user: ISessionUser | null;
}

/**
 * Kết quả src/proxy.ts kiểm access token: hợp lệ (kèm roles), sai/hết hạn, kid không có trong JWKS của identity đang
 * kiểm (token do identity khác ký, hoặc identity vừa đổi cặp khóa), hoặc chưa kiểm được vì không tải được JWKS.
 */
export type AccessTokenCheck =
  | { status: "valid"; roles: string[] }
  | { status: "invalid" }
  | { status: "unknown-key" }
  | { status: "unavailable" };

/** Lý do src/proxy.ts đẩy về /login (tham số reason): sai vai trò của khu, hoặc token do identity khác ký. */
export type LoginRedirectReason = "forbidden" | "key-mismatch";
