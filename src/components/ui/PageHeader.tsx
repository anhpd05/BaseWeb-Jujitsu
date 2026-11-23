import type { CSSProperties, ReactNode } from "react";

type Props = {
  /** Short screen tag (kept for the sitemap/legacy screens; the VIMMA design does not draw it). */
  tag?: string;
  eyebrow: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  actionsStyle?: CSSProperties;
};

export function PageHeader({ eyebrow, title, subtitle, actions, actionsStyle }: Props) {
  return (
    <div className="ph">
      <div className="tx">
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
