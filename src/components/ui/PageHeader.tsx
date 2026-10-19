import type { CSSProperties, ReactNode } from "react";

type Props = {
  /** Red rotated stamp on the left, e.g. "TỔNG QUAN". */
  tag: string;
  eyebrow: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  actionsStyle?: CSSProperties;
};

export function PageHeader({ tag, eyebrow, title, subtitle, actions, actionsStyle }: Props) {
  return (
    <div className="ph">
      <div className="kanji">{tag}</div>
      <div className="tx">
        <div className="eyebrow">{eyebrow}</div>
        <h1 className="h1">{title}</h1>
        {subtitle && <div className="sub">{subtitle}</div>}
      </div>
      {actions && (
        <div className="act" style={actionsStyle}>
          {actions}
        </div>
      )}
    </div>
  );
}
