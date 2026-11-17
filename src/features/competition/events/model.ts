import type { BadgeTone } from "@/components/ui";
import { NOW } from "@/lib/clock";
import { formatDate, formatDateTime } from "@/lib/format";
import type { EventSummary } from "@/api/competition/events";

export type RegistrationWindow = { kind: "nolimit" | "soon" | "closed" | "open"; label: string; tone: BadgeTone; text: string; closingSoon?: boolean; /** Whole days until registration closes (open windows with a deadline). */ daysLeft?: number };

/** Whether clubs can register now, and the sentence explaining it. */
export function registrationWindow(e: Pick<EventSummary, "registrationOpenAt" | "registrationCloseAt">, now = NOW): RegistrationWindow {
  const o = e.registrationOpenAt;
  const c = e.registrationCloseAt;
  if (!o && !c) return { kind: "nolimit", label: "Không giới hạn", tone: "outline", text: "Không đặt mốc đăng ký — BTC nhận đăng ký bất kỳ lúc nào trước khi khóa danh sách." };
  if (o && now < o) return { kind: "soon", label: "Sắp mở", tone: "blue", text: `Mở đăng ký lúc ${formatDateTime(o)}${c ? `, đóng ${formatDateTime(c)}` : ""}.` };
  if (c && now > c) return { kind: "closed", label: "Đã đóng", tone: "neutral", text: `Đã đóng đăng ký lúc ${formatDateTime(c)}.` };
  const left = c ? (new Date(c).getTime() - new Date(now).getTime()) / 864e5 : null;
  return {
    kind: "open",
    label: "Đang mở",
    tone: "ok",
    closingSoon: left != null && left <= 7,
    daysLeft: left != null ? Math.floor(left) : undefined,
    text: c
      ? `Hạn đăng ký ${formatDateTime(c)}${left != null ? ` · còn ${Math.floor(left)} ngày ${Math.floor((left % 1) * 24)} giờ` : ""}`
      : "Không đặt hạn đóng.",
  };
}

/** Date block on the event poster: "14/11" and "TH11 · 2026". */
export const posterDate = (iso: string) => ({ day: formatDate(iso).slice(0, 5), month: `TH${iso.slice(5, 7)} · ${iso.slice(0, 4)}` });
