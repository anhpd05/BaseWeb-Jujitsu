// Kiểu chỉ web dùng cho giao diện: thông báo nổi (store/toast.ts, components/ui/Toast.tsx).

/** Loại thông báo nổi: ok (xác nhận thao tác) hoặc err (lỗi người dùng cần đọc rồi xử lý). */
export type ToastKind = "ok" | "err";

/** Thông báo nổi đang hiện; id đổi mỗi lần gọi để hiệu ứng thả xuống chạy lại kể cả khi trùng câu. */
export interface IToast {
  id: number;
  msg: string;
  kind: ToastKind;
  /** Mốc tắt (ms, Date.now()); giữ mốc thay vì thời lượng để trang mới chỉ hiện phần còn lại. */
  until: number;
}

/** State của store thông báo (src/store/toast.ts): một thông báo mỗi lúc, null khi không có. */
export interface IToastState {
  current: IToast | null;
}
