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

/** Age on a given day (birthday not reached yet => one year less). */
export function ageAt(dob: string | null | undefined, at: string): number | null {
  if (!dob) return null;
  const [by, bm, bd] = dob.slice(0, 10).split("-").map(Number);
  const [ty, tm, td] = at.slice(0, 10).split("-").map(Number);
  let age = ty - by;
  if (tm < bm || (tm === bm && td < bd)) age--;
  return age;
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
