import type { Gender } from "@/types/domain";

// Formatting helpers. Dates arrive as local ISO strings ("2026-11-14T08:00") and are formatted as text,
// not through Date, so output never depends on the viewer's timezone.

export const pad2 = (n: number) => String(n).padStart(2, "0");

/** 14/11/2026 */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

/** 14/11/2026 08:00 */
export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  return `${formatDate(iso)} ${iso.slice(11, 16)}`;
}

const VIETNAM_OFFSET_MS = 7 * 3600_000;
/** Giờ BE (ISO UTC) → "YYYY-MM-DDTHH:mm" giờ Việt Nam. Dùng cho trang dựng ở server, nơi múi giờ của máy là UTC chứ không
 * phải của người xem; màn chạy ở trình duyệt dùng toLocalDateTime. */
export const toVietnamDateTime = (iso: string) => new Date(Date.parse(iso) + VIETNAM_OFFSET_MS).toISOString().slice(0, 16);

/** Tuổi tính theo năm như BE: năm của ngày `at` trừ năm sinh, không xét đã qua sinh nhật chưa. */
export function ageByYear(dob: string | null | undefined, at: string): number | null {
  if (!dob) return null;
  return Number(at.slice(0, 4)) - Number(dob.slice(0, 4));
}

export const genderLabel = (g: Gender | null | undefined) => (g === "M" ? "Nam" : g === "F" ? "Nữ" : "Hỗn hợp");

/** "Nguyễn Văn An" -> "VA" */
export function initials(fullName: string): string {
  const p = fullName.trim().split(/\s+/);
  return p.length < 2 ? p[0].slice(0, 2).toUpperCase() : (p[p.length - 2][0] + p[p.length - 1][0]).toUpperCase();
}

/** Masks an ID card number: 012•••••5678 */
export const maskId = (id: string | null | undefined) => (id ? `${id.slice(0, 3)}•••••${id.slice(-4)}` : "—");

export const percent = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

// Số có dấu chấm ngăn hàng nghìn kiểu Việt Nam (12.480); dùng chung để mọi màn in số giống nhau.
const NUMBER_VI = new Intl.NumberFormat("vi-VN");
export const formatNumber = (n: number) => NUMBER_VI.format(n);
