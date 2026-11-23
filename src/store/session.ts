import { create } from "zustand";
import type { ISession, ISessionState } from "@/types/identity.auth";

// Phiên đăng nhập của tab (zustand): chỉ giữ tài khoản lấy từ GET /api/identity/admin/me. Dùng store thay Context vì
// axios (ngoài React) phải xóa được phiên khi refresh token hết hiệu lực. Token không nằm ở đây.
const useSessionStore = create<ISessionState>(() => ({ session: undefined }));

// Phiên hiện tại cho component; undefined: chưa biết (đang khôi phục sau F5), null: chưa đăng nhập.
export const useSession = () => useSessionStore((state) => state.session);

// Đọc phiên hiện tại ngoài component (axios, hàm đăng nhập), không gọi mạng.
export const getSession = () => useSessionStore.getState().session;

// Ghi phiên mới (null = đăng xuất, undefined = chưa biết); mọi component đang dùng useSession tự vẽ lại.
export const setSession = (session: ISession | null | undefined) => useSessionStore.setState({ session });
