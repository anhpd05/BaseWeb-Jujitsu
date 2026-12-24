// identity · đăng nhập tài khoản nội bộ (admin). Access token 15 phút (bộ nhớ + cookie vijj_admin_at); refresh token
// 7 ngày do identity đặt cookie HttpOnly, xoay vòng mỗi lần làm mới. Giám định không có tài khoản: vào bằng PIN tại sân.
import { ApiError, endLocalSession, identity, saveAccessToken, setPermissionDeniedHandler } from "@/lib/http";
import { endSessionByUser, getSession, setSession } from "@/store/session";
import type { IAccessTokenResponse, IAdminProfileResponse, ISession } from "@/types/identity.auth";

// Đọc hồ sơ admin đang đăng nhập thành phiên (role đơn thành mảng roles, quyền thành mảng code), không ghi vào store;
// token hết hạn thì client tự làm mới một lần.
async function fetchSession(): Promise<ISession> {
  const profile = await identity.get<IAdminProfileResponse>("/admin/me");
  return {
    user: {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name,
      roles: [profile.role],
      permissions: profile.permissions.map((permission) => permission.code),
    },
  };
}

// Đọc hồ sơ admin đang đăng nhập rồi ghi vào phiên.
async function loadSession(): Promise<ISession> {
  const session = await fetchSession();
  setSession(session);
  return session;
}

// Bị từ chối vì thiếu quyền: tải lại hồ sơ để menu, nút theo quyền mới. Chỉ ghi khi phiên lúc bắt đầu và lúc xong
// vẫn là cùng tài khoản (tránh ghi hồ sơ cũ sau khi đã đăng xuất, đổi tài khoản); lỗi thì bỏ qua.
setPermissionDeniedHandler(() => {
  const startedFor = getSession()?.user.id;
  if (!startedFor) return;
  void fetchSession()
    .then((session) => {
      if (getSession()?.user.id === startedFor && session.user.id === startedFor) setSession(session);
    })
    .catch(() => undefined);
});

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
export const changePassword = (current: string, next: string) => identity.post("/admin/auth/change-password", { current, next });

/** Dữ liệu đăng ký fan, đúng tên trường của BE (RegisterDto). */
export interface IRegisterInput {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
}

// Fan tự đăng ký (POST /auth/register, không cần token); email đã có thì BE trả 409.
export const registerFan = (input: IRegisterInput) => identity.post<{ id: string; email: string }>("/auth/register", input, { anonymous: true });
