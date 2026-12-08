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

/** State của store thanh menu (src/store/sidebar.ts): thu gọn cả thanh và các nhóm đang đóng, nhớ qua lần tải lại. */
export interface ISidebarState {
  /** true = thanh menu chỉ còn icon (như màn nhỏ), người dùng tự bấm nút Thu gọn. */
  collapsed: boolean;
  /** Khóa nhóm đã đóng, dạng "<khu>:<tên nhóm>" (nhóm của khu btc không trùng nhóm của khu admin). */
  closedGroups: string[];
  toggleCollapsed: () => void;
  /** Đóng nhóm đang mở, mở nhóm đang đóng. */
  toggleGroup: (groupKey: string) => void;
  /** Nạp trạng thái đã lưu; gọi một lần sau khi trang hiện, để lần vẽ đầu của server và trình duyệt giống nhau. */
  hydrate: () => void;
}
