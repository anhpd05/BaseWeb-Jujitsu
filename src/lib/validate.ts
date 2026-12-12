// Kiểm dữ liệu nhập ở form BTC. Chỉ để báo lỗi sớm cho người dùng; BE vẫn phải kiểm lại.
import { NOW } from "./clock";

// Số điện thoại Việt Nam: 10 số bắt đầu bằng 0, hoặc +84 thay cho số 0; cho phép dấu cách, chấm, gạch giữa các số.
export const isVnPhone = (v: string) => /^(0|\+84)\d{9}$/.test(v.replace(/[\s.-]/g, ""));

// CCCD gắn chip: đúng 12 chữ số.
export const isCccd = (v: string) => /^\d{12}$/.test(v.trim());

// Ngày hôm nay theo đồng hồ nghiệp vụ (NOW), dạng yyyy-mm-dd để làm `max` của ô ngày và so chuỗi.
export const todayIso = () => NOW.slice(0, 10);

// Năm của đồng hồ nghiệp vụ.
export const currentYear = () => Number(NOW.slice(0, 4));

// Ngày sinh (yyyy-mm-dd) không được sau hôm nay.
export const isPastOrToday = (isoDate: string) => isoDate <= todayIso();

// Chuỗi id trên URL là số nguyên dương (vd. /btc/refCatalog/12); "abc", "1.5", "-3" đều sai.
export const isPositiveIntId = (v: string) => /^[1-9]\d*$/.test(v);

// Năm sinh trọng tài hợp lệ: từ 1930 tới năm nay trừ 18 (trọng tài phải đủ 18 tuổi).
export const refereeBirthYearRange = () => ({ min: 1930, max: currentYear() - 18 });

// Kiểm năm sinh trọng tài: để trống được; có nhập thì phải là số nguyên trong khoảng trên. Trả câu lỗi, hợp lệ thì null.
export function refereeBirthYearError(v: string): string | null {
  if (!v.trim()) return null;
  const { min, max } = refereeBirthYearRange();
  const y = Number(v);
  return Number.isInteger(y) && y >= min && y <= max ? null : `Năm sinh phải từ ${min} đến ${max}.`;
}
