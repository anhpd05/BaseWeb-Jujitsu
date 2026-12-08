// Chống lặp tự quay lại từ /login về trang cũ (LoginView): ghi trang đích vừa tự quay lại; cùng trang đích bị đẩy về
// /login lần nữa trong 10 giây mà chưa vào được khu thì coi là quay lại thất bại (proxy và trình duyệt bất đồng về phiên).
const AUTO_RETURN_KEY = "vijj.login.autoReturn";
const AUTO_RETURN_WINDOW_MS = 10_000;

/** Lần tự quay lại gần nhất: trang đích và thời điểm (ms). */
interface IAutoReturnMark {
  next: string;
  at: number;
}

// Đọc mốc đã ghi; null khi chưa có hoặc dữ liệu hỏng.
function readMark(): IAutoReturnMark | null {
  try {
    const mark: unknown = JSON.parse(sessionStorage.getItem(AUTO_RETURN_KEY) ?? "null");
    if (!mark || typeof mark !== "object") return null;
    const { next, at } = mark as Partial<IAutoReturnMark>;
    return typeof next === "string" && typeof at === "number" ? { next, at } : null;
  } catch {
    return null;
  }
}

// Ghi nhận một lần tự quay lại `next`; false khi chính `next` vừa tự quay lại trong 10 giây mà chưa vào được khu. Trang
// đích khác thì luôn được quay lại. Storage bị chặn thì vẫn cho quay lại: khi đó cookie thường cũng bị chặn và LoginView
// đã dừng trước bằng câu báo cookie.
export function claimAutoReturn(next: string): boolean {
  const mark = readMark();
  if (mark?.next === next && Date.now() - mark.at < AUTO_RETURN_WINDOW_MS) return false;
  try {
    sessionStorage.setItem(AUTO_RETURN_KEY, JSON.stringify({ next, at: Date.now() } satisfies IAutoReturnMark));
  } catch {
    // Storage bị chặn: không ghi được mốc, vẫn cho quay lại.
  }
  return true;
}

// Xóa mốc khi đã vào được khu với phiên hợp lệ (AuthProvider gọi): lần bị đẩy về /login sau đó là chuyện mới, được tự
// quay lại tiếp.
export function clearAutoReturn() {
  try {
    sessionStorage.removeItem(AUTO_RETURN_KEY);
  } catch {
    // Storage bị chặn thì cũng không có mốc để xóa.
  }
}
