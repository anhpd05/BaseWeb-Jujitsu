import { createRemoteJWKSet, errors as joseErrors, jwtVerify, type JWTVerifyGetKey } from "jose";
import { NextResponse, type NextRequest } from "next/server";
import { areaAllows, AREA_ROLES, OPEN_HEADJUDGE_SCREENS, type Role } from "@/lib/navigation";
import { VENUE_DESK_SCREENS, VENUE_MODE } from "@/lib/venue-mode";
import { verifyAccessToken as verifyMockAccessToken } from "@/mocks/identity/tokens";
import type { AccessTokenCheck, LoginRedirectReason } from "@/types/identity.auth";

// Lớp chặn đầu tiên (Next 16 đổi tên middleware thành proxy): chạy trên server trước khi trả trang của khu nội bộ.
// Kiểm nhanh cookie vijj_admin_at → chữ ký JWT → vai trò của khu; sai thì chuyển về /login. Không gọi identity mỗi
// request, và không thay lớp kiểm thật: gateway + BE vẫn kiểm JWT ở mọi request API.

const ACCESS_TOKEN_COOKIE = "vijj_admin_at";

// identity chạy BE thật (NEXT_PUBLIC_REAL_SERVICES có "identity") thì kiểm chữ ký bằng JWKS; không thì token là token
// giả của mock (src/mocks/identity/tokens.ts).
const IDENTITY_IS_REAL = (process.env.NEXT_PUBLIC_REAL_SERVICES ?? "")
  .split(",")
  .map((name) => name.trim())
  .includes("identity");

// Gateway mà trình duyệt đang gọi. NEXT_PUBLIC_API_URL có giá trị (production): trình duyệt gọi thẳng gateway đó.
// Để trống khi `next dev`: trình duyệt gọi /api/* của chính dev server, rewrites chuyển tới DEV_API_PROXY_TARGET đọc lúc
// khởi động. Proxy lấy JWKS qua cùng đường đó để luôn kiểm bằng khóa của identity đã ký token, kể cả khi
// .env.development.local đổi target mà chưa chạy lại npm run dev (proxy đọc env mới, rewrites thì chưa). Cổng là PORT
// mà Next đặt khi mở cổng (start-server.js), không lấy từ request để header Host, X-Forwarded-* không đổi được đích.
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

// Image chấm tại sân (DEV_API_PROXY_TARGET đặt lúc build và lúc chạy) dùng cùng đường rewrites như `next dev`.
function jwksOrigin(): string | null {
  if (API_URL) return API_URL;
  const viaRewrites = process.env.NODE_ENV === "development" || !!process.env.DEV_API_PROXY_TARGET;
  if (viaRewrites && process.env.PORT) return `http://localhost:${process.env.PORT}`;
  return null;
}

// Khóa công khai của identity; jose tải một lần rồi giữ mãi trong bộ nhớ server (giống gateway, cacheMaxAge Infinity)
// và tự tải lại khi gặp kid lạ (đổi cặp khóa, cách nhau tối thiểu 30 giây). Chờ tối đa 1,5 giây vì mỗi lần chờ là một
// lần mở trang bị treo. Tạo ở request đầu tiên vì lúc nạp module chưa chắc đã có PORT.
let identityKeys: JWTVerifyGetKey | null | undefined;
function getIdentityKeys(): JWTVerifyGetKey | null {
  if (identityKeys === undefined) {
    const origin = jwksOrigin();
    identityKeys = origin
      ? createRemoteJWKSet(new URL(`${origin}/api/identity/.well-known/jwks.json`), { timeoutDuration: 1500, cacheMaxAge: Infinity })
      : null;
  }
  return identityKeys;
}

// Lỗi tải JWKS (mạng, HTTP khác 200, body hỏng, quá giờ): lỗi hạ tầng, không phải lỗi của token.
class KeySetUnavailableError extends Error {}

// Tìm khóa theo kid của token, tách lỗi tải JWKS khỏi lỗi của token như gateway (libs/guards/src/lib/jwks.verifier.ts):
// chỉ "không có kid khớp" là lỗi token; jose ném JOSEError chung cho HTTP lỗi nên phải bọc ở đây.
const resolveIdentityKey: JWTVerifyGetKey = async (header, token) => {
  // identity luôn ký kèm kid; thiếu kid là token sai dạng, chặn trước khi tải JWKS (vẫn chặn được khi identity tắt).
  if (typeof header.kid !== "string" || header.kid === "") throw new joseErrors.JWSInvalid("token thiếu kid");
  const keys = getIdentityKeys();
  if (!keys) throw new KeySetUnavailableError("thiếu NEXT_PUBLIC_API_URL (production) hoặc PORT (next dev, image chấm tại sân)");
  try {
    return await keys(header, token);
  } catch (error) {
    if (error instanceof joseErrors.JWKSNoMatchingKey) throw error;
    throw new KeySetUnavailableError(error instanceof Error ? error.message : String(error));
  }
};

// Kiểm access token admin; điều kiện giống gateway (libs/guards/src/lib/jwks.verifier.ts, auth.model.ts của BE).
// Không tải được JWKS thì trả "unavailable" để proxy cho qua: gateway mới là lớp quyết định, không khóa cả web vì
// identity tạm lỗi. kid không có trong JWKS thì "unknown-key": token do identity khác ký (dev server đổi BE) hoặc identity
// vừa đổi cặp khóa. Token sai chữ ký, sai iss/aud, hết hạn, thiếu kid thì "invalid".
async function checkAccessToken(token: string): Promise<AccessTokenCheck> {
  if (!IDENTITY_IS_REAL) {
    const caller = verifyMockAccessToken(token);
    return caller ? { status: "valid", roles: caller.roles } : { status: "invalid" };
  }
  try {
    const { payload } = await jwtVerify(token, resolveIdentityKey, { algorithms: ["RS256"], issuer: "identity", audience: "vijj-api" });
    if (payload.type !== "admin") return { status: "invalid" };
    const roles = Array.isArray(payload.roles) ? payload.roles.filter((role): role is string => typeof role === "string") : [];
    return { status: "valid", roles };
  } catch (error) {
    if (error instanceof joseErrors.JWKSNoMatchingKey) return { status: "unknown-key" };
    if (!(error instanceof KeySetUnavailableError)) return { status: "invalid" };
    console.error("proxy: không tải được JWKS của identity, cho qua để gateway kiểm:", error.message);
    return { status: "unavailable" };
  }
}

// Chuyển về /login, giữ trang đang mở trong next để đăng nhập (hoặc khôi phục phiên) xong quay lại đúng chỗ.
function redirectToLogin(request: NextRequest, reason?: LoginRedirectReason) {
  const url = new URL("/login", request.url);
  url.searchParams.set("next", request.nextUrl.pathname + request.nextUrl.search);
  if (reason) url.searchParams.set("reason", reason);
  return NextResponse.redirect(url);
}

// Chặn mở trang của khu nội bộ khi không có phiên hợp lệ hoặc vai trò không thuộc khu (AREA_ROLES).
export async function proxy(request: NextRequest) {
  // matcher bên dưới chỉ cho /btc, /admin, /headjudge vào đây nên đoạn đầu đường dẫn luôn là tên khu.
  const [, area, screen] = request.nextUrl.pathname.split("/") as [string, Role, string | undefined];
  if (area === "headjudge" && screen && OPEN_HEADJUDGE_SCREENS.includes(screen)) return NextResponse.next();
  // Chế độ venue: màn bàn trọng tài chính dùng mã bàn của laptop (AuthProvider kiểm token bàn), không cần tài khoản cloud.
  if (VENUE_MODE && area === "headjudge" && screen && VENUE_DESK_SCREENS.includes(screen)) return NextResponse.next();
  const allowed = AREA_ROLES[area];
  if (!allowed) return NextResponse.next();

  const cookie = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  if (!cookie) return redirectToLogin(request);
  let token = cookie;
  try {
    token = decodeURIComponent(cookie);
  } catch {
    // Giá trị không mã hóa URL hợp lệ thì để nguyên; kiểm chữ ký bên dưới sẽ báo hỏng.
  }

  const check = await checkAccessToken(token);
  if (check.status === "unavailable") return NextResponse.next();
  if (check.status === "invalid" || check.status === "unknown-key") {
    const response = redirectToLogin(request, check.status === "unknown-key" ? "key-mismatch" : undefined);
    response.cookies.delete(ACCESS_TOKEN_COOKIE);
    return response;
  }
  if (!areaAllows(area, check.roles)) return redirectToLogin(request, "forbidden");
  return NextResponse.next();
}

export const config = {
  matcher: ["/btc/:path*", "/admin/:path*", "/headjudge/:path*"],
};
