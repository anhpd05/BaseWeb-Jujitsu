// identity · đăng nhập tài khoản nội bộ (admin). Access token 15 phút (bộ nhớ + cookie vijj_admin_at); refresh token
// 7 ngày do identity đặt cookie HttpOnly, xoay vòng mỗi lần làm mới. Giám định không có tài khoản: vào bằng PIN tại sân.
import { ApiError, endLocalSession, identity, saveAccessToken } from "@/lib/http";
import { endSessionByUser, getSession, setSession } from "@/store/session";
import type { IAccessTokenResponse, IAdminProfileResponse, ISession } from "@/types/identity.auth";

// Lấy hồ sơ admin đang đăng nhập rồi ghi vào phiên (role đơn của identity thành mảng roles của giao diện);
// token hết hạn thì client tự làm mới một lần.
async function loadSession(): Promise<ISession> {
  const profile = await identity.get<IAdminProfileResponse>("/admin/me");
  const session: ISession = { user: { id: profile.id, email: profile.email, fullName: profile.full_name, roles: [profile.role] } };
  setSession(session);
  return session;
}

// Đăng nhập admin bằng email và mật khẩu: lưu access token rồi tải hồ sơ; sai thông tin thì ném ApiError.
export async function login(email: string, password: string): Promise<ISession> {
  const tokens = await identity.post<IAccessTokenResponse>("/admin/auth/login", { email, password }, { anonymous: true });
  saveAccessToken(tokens.access_token, tokens.expires_in);
  // Token đã là của tài khoản mới: hồ sơ cũ (nếu có) không còn đúng, để "chưa biết" cho tới khi tải được hồ sơ mới.
  setSession(undefined);
  return loadSession();
}

let restoreInFlight: Promise<ApiError | null> | null = null;

// Khôi phục phiên sau F5 hoặc khi mở tab mới. Chỉ khi identity trả 401 mới xóa phiên (trang chuyển về /login); lỗi hạ
// tầng (503, timeout, mất mạng) thì phiên vẫn "chưa biết" và trả lỗi đó để màn hình cho thử lại.
export function restoreSession(): Promise<ApiError | null> {
  if (getSession() !== undefined) return Promise.resolve(null);
  restoreInFlight ??= loadSession()
    .then(
      () => null,
      (error: unknown) => {
        if (error instanceof ApiError && error.kind === "unauthorized") {
          endLocalSession();
          return null;
        }
        return error instanceof ApiError ? error : new ApiError("Không khôi phục được phiên đăng nhập.", 0);
      },
    )
    .finally(() => {
      restoreInFlight = null;
    });
  return restoreInFlight;
}

// Đăng xuất: identity kết thúc phiên và xóa cookie refresh. Không bao giờ ném lỗi (nút đăng xuất chỉ chờ xong rồi
// chuyển trang); phiên trên tab luôn bị xóa, kể cả khi không gọi được identity. Đánh dấu do người dùng thoát để về
// /login trơn, người đăng nhập sau trên cùng máy không bị đưa vào trang của người trước.
export async function logout(): Promise<void> {
  try {
    await identity.post("/admin/auth/logout");
  } catch {
    // Không tới được identity: cookie refresh có thể còn hiệu lực tới hết hạn; tab vẫn đăng xuất.
  } finally {
    endLocalSession();
    endSessionByUser();
  }
}

/** The signed-in account changes its own password. */
export const changePassword = (current: string, next: string) => identity.post("/auth/change-password", { current, next });
