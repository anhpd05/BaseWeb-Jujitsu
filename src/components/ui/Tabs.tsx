import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TabItem<T extends string> = { value: T; label: ReactNode; count?: number; /** Màu số đếm (`data-tone`): "ok" | "red" | "amber" | "grey". */ tone?: string };

const NAV_KEYS = ["ArrowLeft", "ArrowRight", "Home", "End"];

/** Underlined tabs with an optional count next to each label. Keyboard: Tab reaches the selected tab only, arrows /
 *  Home / End move and select (WAI-ARIA tabs). `label` names the tab list for screen readers. */
export function Tabs<T extends string>({ items, value, onChange, label, style }: { items: TabItem<T>[]; value: T; onChange: (v: T) => void; label?: string; style?: CSSProperties }) {
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!NAV_KEYS.includes(e.key)) return;
    e.preventDefault();
    const i = items.findIndex((t) => t.value === value);
    const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
    onChange(items[next].value);
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label={label} style={style} onKeyDown={onKeyDown}>
      {items.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={t.value === value}
          tabIndex={t.value === value ? 0 : -1}
          className={cn("tab", t.value === value && "on")}
          onClick={() => onChange(t.value)}
        >
          {t.label}
          {t.count != null && <span className="n" data-tone={t.tone}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
