import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

export type BadgeTone = "neutral" | "pending" | "ok" | "red" | "live" | "blue" | "navy" | "teal" | "ink" | "outline" | "red-outline";

const TONE: Record<BadgeTone, string> = {
  neutral: "",
  pending: "b-pend",
  ok: "b-ok",
  red: "b-red",
  live: "b-live live",
  blue: "b-blue",
  navy: "b-navy",
  teal: "b-teal",
  ink: "b-ink",
  outline: "b-line",
  "red-outline": "b-redline",
};

/** Status pill. `live` pulses. */
export function Badge({ tone = "neutral", children, className, style }: { tone?: BadgeTone; children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <span className={cn("badge", TONE[tone], className)} style={style}>
      {children}
    </span>
  );
}

/** Small warning chip shown under a row (e.g. "Thiếu ngày sinh"). */
export function WarnChip({ tone = "amber", icon = true, children }: { tone?: "amber" | "red" | "grey"; /** Leading alert icon (some screens show the bare text). */ icon?: boolean; children: ReactNode }) {
  return (
    <span className={cn("wchip", tone !== "amber" && tone)}>
      {icon && <Icon name="alert" />}
      {children}
    </span>
  );
}

/** Dark weight/category tag, e.g. "60kg". */
export const Tag = ({ children }: { children: ReactNode }) => <span className="tagk">{children}</span>;
