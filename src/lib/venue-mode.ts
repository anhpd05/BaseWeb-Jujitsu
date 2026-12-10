// Chế độ venue: bàn trọng tài chính, màn trình chiếu chạy trên một laptop sân, gọi scoring-venue (localhost) thay cho
// cloud. Bật khi có NEXT_PUBLIC_VENUE_URL và NEXT_PUBLIC_REAL_SERVICES có "venue"; khi đó màn bàn không đòi tài khoản
// cloud mà dùng mã bàn, để mất Internet vẫn vào được. Không phụ thuộc axios để proxy.ts dùng được.

/** Gốc API của venue, vd. http://localhost:3006/api/venue. */
export const VENUE_URL = (process.env.NEXT_PUBLIC_VENUE_URL ?? "").replace(/\/+$/, "");

export const VENUE_MODE =
  VENUE_URL !== "" &&
  (process.env.NEXT_PUBLIC_REAL_SERVICES ?? "")
    .split(",")
    .map((entry) => entry.trim())
    .includes("venue");

/** Màn của khu headjudge mà bàn trọng tài chính dùng; chế độ venue bỏ login cloud cho các màn này. */
export const VENUE_DESK_SCREENS = ["tournaments", "scoreSystem", "headJudge"];

// ── Token phiên bàn (POST /desk/login): localStorage, mọi tab trên laptop dùng chung một phiên (mở Bàn điều khiển,
// Tablet ở tab mới không phải nhập lại mã); "Rời bàn" ở một tab thì mọi tab cùng thoát (sự kiện storage) ──

const DESK_TOKEN_KEY = "vijj_venue_desk";
const listeners = new Set<() => void>();

export function getDeskToken(): string | null {
  return typeof window === "undefined" ? null : localStorage.getItem(DESK_TOKEN_KEY);
}

export function setDeskToken(token: string | null) {
  if (token) localStorage.setItem(DESK_TOKEN_KEY, token);
  else localStorage.removeItem(DESK_TOKEN_KEY);
  listeners.forEach((listener) => listener());
}

/**
 * Xoá token khi venue từ chối nó, nhưng chỉ khi tab vẫn đang giữ đúng token đó: lời từ chối của token cũ (tab vừa
 * đăng nhập lại) không được đăng xuất cả bàn.
 */
export function clearDeskToken(rejected: string | null | undefined) {
  if (rejected && getDeskToken() === rejected) setDeskToken(null);
}

/** Đăng ký nghe token đổi ở tab này và tab khác (cho useSyncExternalStore); trả hàm huỷ. */
export function subscribeDeskToken(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === DESK_TOKEN_KEY || event.key === null) listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}
