import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

export type TabItem<T extends string> = { value: T; label: string; count?: number; /** Màu số đếm (`data-tone`): "ok" | "red" | "amber" | "grey". */ tone?: string };

/** Underlined tabs with an optional count next to each label. */
export function Tabs<T extends string>({ items, value, onChange, style }: { items: TabItem<T>[]; value: T; onChange: (v: T) => void; style?: CSSProperties }) {
  return (
    <div className="tabs" role="tablist" style={style}>
      {items.map((t) => (
        <button key={t.value} type="button" role="tab" aria-selected={t.value === value} className={cn("tab", t.value === value && "on")} onClick={() => onChange(t.value)}>
          {t.label}
          {t.count != null && <span className="n" data-tone={t.tone}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
