import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "./Icon";

const ALERT_ICON: Record<"info" | "warn" | "err" | "ok", IconName> = { info: "info", warn: "alert", err: "alert", ok: "ok" };

export function Alert({ tone = "info", icon, action, children }: {
  tone?: "info" | "warn" | "err" | "ok";
  /** Overrides the tone's default icon; `null` hides it. */
  icon?: IconName | null;
  /** Rendered at the right end (e.g. a "Bỏ qua" link). */
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={cn("alert", tone)} role={tone === "err" ? "alert" : undefined}>
      {icon !== null && (
        <span className="ico">
          <Icon name={icon ?? ALERT_ICON[tone]} />
        </span>
      )}
      <div className="grow">{children}</div>
      {action}
    </div>
  );
}

export function EmptyState({ title, children }: { title?: string; children?: ReactNode }) {
  return (
    <div className="empty">
      {title && <div className="t">{title}</div>}
      {children}
    </div>
  );
}

/** Definition list: <KeyValue items={[["Họ tên", name], …]} />. */
export function KeyValue({ items }: { items: [ReactNode, ReactNode, string?][] }) {
  return (
    <dl className="kv">
      {items.map(([k, v, cls], i) => (
        <div key={i} style={{ display: "contents" }}>
          <dt>{k}</dt>
          <dd className={cls}>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export const Help = ({ children, style }: { children: ReactNode; style?: React.CSSProperties }) => (
  <span className="fhelp" style={style}>
    {children}
  </span>
);
