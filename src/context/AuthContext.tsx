"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { logout, restoreSession } from "@/api/identity/auth";
import { clearAutoReturn } from "@/features/identity/auth";
import { Button } from "@/components/ui";
import { StateFrame } from "@/components/layout/PageStates";
import type { ApiError } from "@/lib/http";
import { areaAllows, AREA_ROLES, ROLE_INFO, type Role } from "@/lib/navigation";
import { hasPermission, isSuperAdmin, type PermCode } from "@/lib/permissions";
import { DESK_USER, isVenueDesk, useDeskToken } from "@/lib/venue-desk";
import { useSession, useSessionEndedByUser } from "@/store/session";
import type { IAuthContextValue } from "@/types/identity.auth";

const AuthContext = createContext<IAuthContextValue<Role> | null>(null);

// Bọc khung một khu nội bộ (AppLayout): khôi phục phiên sau F5, chặn tài khoản không có vai trò của khu, rồi cấp
// { area, user } cho mọi màn bên trong qua useAuth(). Gateway vẫn kiểm quyền mỗi request; đây chỉ để không vẽ trang
// mà mọi request sẽ bị từ chối. Khu trọng tài chính trên laptop sân (chế độ venue): phiên là token bàn do /login cấp
// bằng mã bàn, không hỏi identity để mất Internet vẫn vào được.
export function AuthProvider({ area, children }: { area: Role; children: ReactNode }) {
  const session = useSession();
  const endedByUser = useSessionEndedByUser();
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const venueDesk = isVenueDesk(area);
  const deskToken = useDeskToken();
  // Khu cần tài khoản cloud (identity).
  const cloud = !!AREA_ROLES[area] && !venueDesk;
  const [restoreError, setRestoreError] = useState<ApiError | null>(null);
  // Giữ cùng một object khi khu và phiên không đổi, để các màn đọc useAuth() không vẽ lại vô cớ.
  const value = useMemo(
    () => ({ area, user: venueDesk ? (deskToken ? DESK_USER : null) : (session?.user ?? null) }),
    [area, session, venueDesk, deskToken],
  );

  // Vừa F5 hoặc mở tab mới thì phiên chưa biết: hỏi identity (GET /admin/me, tự làm mới token nếu cần).
  useEffect(() => {
    if (cloud) void restoreSession().then(setRestoreError);
  }, [cloud]);

  // Mất phiên: xóa dữ liệu đã tải của tài khoản cũ rồi về /login. Bấm Thoát thì về /login trơn; hết hạn hoặc bị thu hồi
  // thì giữ trang đang mở (cả query ?eventId=...) trong next để đăng nhập xong quay lại đúng màn.
  useEffect(() => {
    if (!cloud || session !== null) return;
    queryClient.clear();
    // Effect chỉ chạy ở trình duyệt nên có window.
    router.replace(endedByUser ? "/login" : `/login?next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [cloud, session, endedByUser, pathname, router, queryClient]);

  // Bàn trên laptop sân chưa có token (chưa nhập mã, rời bàn, token hết hạn): về /login, giữ màn đang mở trong next.
  // undefined là chưa đọc sessionStorage nên chưa chuyển.
  useEffect(() => {
    if (venueDesk && deskToken === null) router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [venueDesk, deskToken, pathname, router]);

  // Đã vào được khu với phiên hợp lệ: lần tự quay lại từ /login (nếu có) đã thành công, xóa mốc chống lặp.
  useEffect(() => {
    if (cloud && session && areaAllows(area, session.user.roles)) clearAutoReturn();
  }, [cloud, area, session]);

  if (venueDesk) return deskToken ? <AuthContext.Provider value={value}>{children}</AuthContext.Provider> : null;
  // Khu không cần tài khoản (giám định vào bằng PIN): không chặn, user là null.
  if (!cloud) return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
  // Lỗi hạ tầng lúc khôi phục (identity tạm lỗi, mất mạng) không phải đăng xuất: cho thử lại, không đẩy về /login.
  if (session === undefined && restoreError)
    return (
      <StateFrame standalone title="Chưa khôi phục được phiên đăng nhập">
        <span>{restoreError.message}</span>
        <div className="st-acts">
          {restoreError.retriable && (
            <Button
              variant="primary"
              onClick={() => {
                setRestoreError(null);
                void restoreSession().then(setRestoreError);
              }}
            >
              Thử lại
            </Button>
          )}
          {/* Lỗi không tự khỏi (hồ sơ bị xóa, 403) thì thử lại vô ích: đăng xuất để effect ở trên đưa về /login. */}
          <Button onClick={() => void logout()}>Đăng nhập lại</Button>
        </div>
      </StateFrame>
    );
  // Đang hỏi identity (F5, mở tab mới): báo trạng thái thay vì để trống cả màn trong lúc chờ.
  if (session === undefined)
    return (
      <StateFrame standalone title="Đang khôi phục phiên đăng nhập…" role="status" aria-live="polite">
        Đang kiểm tra tài khoản với hệ thống đăng nhập.
      </StateFrame>
    );
  if (!session) return null;
  if (!areaAllows(area, session.user.roles))
    return (
      <StateFrame standalone title="Tài khoản không có quyền vào khu này">
        <span>
          {session.user.fullName} chưa được cấp vai trò để vào khu {ROLE_INFO[area].label}. Nhờ quản trị cao nhất cấp vai
          trò, hoặc đăng nhập bằng tài khoản khác.
        </span>
        <div className="st-acts">
          <Button variant="primary" onClick={() => router.push("/login")}>
            Đăng nhập tài khoản khác
          </Button>
        </div>
      </StateFrame>
    );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Khu đang dùng và tài khoản đang đăng nhập; chỉ gọi được trong AuthProvider (ném lỗi nếu gọi ngoài).
export function useAuth(): IAuthContextValue<Role> {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth phải được gọi bên trong AuthProvider.");
  return value;
}

// Tài khoản đang đăng nhập có quyền `code` không (SUPER_ADMIN luôn có); chỉ gọi trong AuthProvider.
export function useCan(code: PermCode | undefined): boolean {
  return hasPermission(useAuth().user, code);
}

// Tài khoản đang đăng nhập có phải SUPER_ADMIN không; dùng cho nút ghi role và tài khoản admin.
export function useIsSuperAdmin(): boolean {
  return isSuperAdmin(useAuth().user);
}
