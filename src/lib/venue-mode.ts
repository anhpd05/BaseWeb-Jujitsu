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

// ── Token phiên bàn (POST /desk/login): sessionStorage của tab, đóng tab là phải nhập lại mã ──

const DESK_TOKEN_KEY = "vijj_venue_desk";
const listeners = new Set<() => void>();

export function getDeskToken(): string | null {
  return typeof window === "undefined" ? null : sessionStorage.getItem(DESK_TOKEN_KEY);
}

export function setDeskToken(token: string | null) {
  if (token) sessionStorage.setItem(DESK_TOKEN_KEY, token);
  else sessionStorage.removeItem(DESK_TOKEN_KEY);
  listeners.forEach((listener) => listener());
}

/** Đăng ký nghe token đổi (cho useSyncExternalStore); trả hàm huỷ. */
export function subscribeDeskToken(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
