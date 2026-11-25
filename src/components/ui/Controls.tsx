import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Pill filter group (single choice). */
export function Chips<T extends string>({ value, options, onChange, tone }: {
  value: T;
  options: { value: T; label: ReactNode }[];
  onChange: (v: T) => void;
  /** Red fill for the active chip instead of ink. */
  tone?: "red";
}) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button key={o.value} type="button" className={cn("chip", tone, o.value === value && "on")} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** On/off toggle with its label. `mixed`: part of a group is on (knob centred, amber track); the click still goes to `onToggle`. */
export function Switch({ on, mixed, label, onToggle, disabled, style, "aria-label": ariaLabel }: {
  on: boolean;
  mixed?: boolean;
  label: ReactNode;
  onToggle: () => void;
  disabled?: boolean;
  style?: CSSProperties;
  /** Accessible name when `label` is empty or not descriptive on its own. */
  "aria-label"?: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={ariaLabel} className={cn("switch", on && "on", !on && mixed && "is-mixed")} onClick={onToggle} disabled={disabled} style={style}>
      <span className="tr">
        <span className="kn" />
      </span>
      {label}
    </button>
  );
}

/** Thin progress bar, `value` 0–100. */
export const Progress = ({ value, width, style }: { value: number; width?: number | string; style?: CSSProperties }) => (
  <div className="prog" style={{ width, ...style }}>
    <i style={{ width: `${value}%` }} />
  </div>
);

/** Dashed scope tag, e.g. "Giải: …" next to an eyebrow. */
export const Scope = ({ children }: { children: ReactNode }) => <span className="scope">{children}</span>;

/** Coloured dot used in legends (red/blue corner). */
export const Dot = ({ corner }: { corner: "r" | "b" }) => <span className={`dot ${corner}`} />;
