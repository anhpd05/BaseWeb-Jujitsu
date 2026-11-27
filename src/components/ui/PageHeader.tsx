import type { CSSProperties, ReactNode } from "react";
import { Icon } from "./Icon";

type Props = {
  /** Short screen tag (kept for the sitemap/legacy screens; the VIMMA design does not draw it). */
  tag?: string;
  eyebrow: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  actionsStyle?: CSSProperties;
  /** "Back to list" link drawn above the eyebrow (detail screens); lives inside the header so the hero band stays first. */
  back?: { label: string; onClick: () => void };
};

export function PageHeader({ eyebrow, title, subtitle, actions, actionsStyle, back }: Props) {
  return (
    <div className="ph">
      <div className="tx">
        {back && (
          <button type="button" className="back" onClick={back.onClick}>
            <Icon name="back" /> {back.label}
          </button>
        )}
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="h1">{title}</h1>
        {subtitle && <span className="sub">{subtitle}</span>}
      </div>
      {actions && (
        <div className="act" style={actionsStyle}>
          {actions}
        </div>
      )}
    </div>
  );
}
