import { create } from "zustand";
import type { ISession, ISessionState } from "@/types/identity.auth";

// Phiên đăng nhập của tab (zustand): chỉ giữ tài khoản lấy từ GET /api/identity/admin/me. Dùng store thay Context vì
// axios (ngoài React) phải xóa được phiên khi refresh token hết hiệu lực. Token không nằm ở đây.
const useSessionStore = create<ISessionState>(() => ({ session: undefined, endedByUser: false }));

// Phiên hiện tại cho component; undefined: chưa biết (đang khôi phục sau F5), null: chưa đăng nhập.
export const useSession = () => useSessionStore((state) => state.session);

// true khi phiên vừa kết thúc vì người dùng bấm Thoát; AuthProvider dựa vào đây để không giữ next khi về /login.
export const useSessionEndedByUser = () => useSessionStore((state) => state.endedByUser);

// Đọc phiên hiện tại ngoài component (axios, hàm đăng nhập), không gọi mạng.
export const getSession = () => useSessionStore.getState().session;

// Ghi phiên mới (null = mất phiên, undefined = chưa biết); mọi component đang dùng useSession tự vẽ lại.
export const setSession = (session: ISession | null | undefined) => useSessionStore.setState({ session, endedByUser: false });

// Kết thúc phiên do người dùng bấm Thoát; ghi cả hai trường một lần để AuthProvider không thấy trạng thái nửa vời.
export const endSessionByUser = () => useSessionStore.setState({ session: null, endedByUser: true });
