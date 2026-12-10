import { create } from "zustand";
import type { IToast, IToastState, ToastKind } from "@/types/web.ui";

// Thông báo nổi (zustand, nằm ngoài cây component của trang): gọi xong rồi router.push vẫn hiện ở trang mới, và lưu vào
// sessionStorage để tải lại cả trang (F5, chuyển trang cứng) vẫn hiện nốt thời gian còn lại.

// Thời gian tự tắt; lỗi để lâu hơn vì người dùng cần đọc rồi sửa, và luôn có nút đóng.
const DURATION_MS: Record<ToastKind, number> = { ok: 3600, err: 6000 };
const STORAGE_KEY = "vijj.toast";

const useToastStore = create<IToastState>(() => ({ current: null }));
let timer: ReturnType<typeof setTimeout> | undefined;
// Bắt đầu từ Date.now() để id sau khi tải lại trang không trùng id của toast vừa khôi phục.
let lastId = Date.now();

// Ghi toast vào sessionStorage để F5 còn hiện nốt; storage bị chặn (trình duyệt chặn dữ liệu trang) thì toast chỉ sống
// trong bộ nhớ, không làm hỏng lời gọi toast().
function writeStored(toast: IToast | null) {
  try {
    if (toast) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(toast));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage bị chặn: bỏ qua, toast vẫn hiện từ bộ nhớ.
  }
}

// Đọc toast đã lưu; null khi không có, dữ liệu hỏng hoặc storage bị chặn.
function readStored(): IToast | null {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as IToast | null;
  } catch {
    return null;
  }
}

// Ghi toast hiện tại (null = tắt), đồng bộ sessionStorage và hẹn giờ tắt.
function setCurrent(next: IToast | null) {
  clearTimeout(timer);
  writeStored(next);
  if (next) timer = setTimeout(() => setCurrent(null), next.until - Date.now());
  useToastStore.setState({ current: next });
}

// Hiện thông báo; thông báo mới thay thông báo cũ. Gọi được cả ngay trước router.push.
function showToast(msg: string, kind: ToastKind = "ok") {
  setCurrent({ id: ++lastId, msg, kind, until: Date.now() + DURATION_MS[kind] });
}

// Hiện thông báo nổi: toast("Đã lưu") hoặc toast("Sai email hoặc mật khẩu.", "err").
export const useToast = () => showToast;

/** Như useToast() nhưng gọi được ngoài component (store, socket). */
export const toast = showToast;

// Toast đang hiện, cho <Toaster/> vẽ; null khi không có.
export const useCurrentToast = () => useToastStore((state) => state.current);

// Tắt toast đang hiện (nút đóng).
export const dismissToast = () => setCurrent(null);

// Lấy lại toast của trang trước sau khi tải lại cả trang; bỏ qua nếu đã hết giờ hoặc dữ liệu hỏng.
export function restoreToast() {
  if (useToastStore.getState().current) return;
  const saved = readStored();
  if (saved && saved.until > Date.now()) setCurrent(saved);
  else writeStored(null);
}
