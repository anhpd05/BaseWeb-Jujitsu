import type { CSSProperties, HTMLAttributes, KeyboardEvent, ReactNode, TableHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

/** Horizontally scrollable table with the design's header rule. Use plain <thead>/<tbody>/<tr>/<td> inside. */
export function Table({ minWidth, className, style, ...rest }: TableHTMLAttributes<HTMLTableElement> & { minWidth?: number }) {
  return (
    <div className="tw">
      <table className={cn("tbl", className)} style={{ minWidth, ...style }} {...rest} />
    </div>
  );
}

/** Row helpers: `hover` highlights on hover, `sub` is an indented child row. */
export const Tr = ({ hover, sub, className, ...rest }: HTMLAttributes<HTMLTableRowElement> & { hover?: boolean; sub?: boolean }) => (
  <tr className={cn(hover && "hov", sub && "sub", className)} {...rest} />
);

// Props cho hàng bảng bấm được (đi kèm class "clk"): Tab tới được, Enter/Space mở như bấm chuột. Phím bấm trên nút con
// trong hàng không mở hàng, để nút đó tự xử lý.
export const clickableRow = (open: () => void) => ({
  tabIndex: 0,
  onClick: open,
  onKeyDown: (e: KeyboardEvent<HTMLTableRowElement>) => {
    if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
    e.preventDefault();
    open();
  },
});

/** Avatar square + name + meta line, the standard "who" cell. */
export function PersonCell({ initials, color, name, meta, size, children, style }: {
  initials: string;
  color?: string;
  name: ReactNode;
  meta?: ReactNode;
  size?: number;
  children?: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <div className="who" style={style}>
      <div className="av" style={{ background: color, ...(size ? { width: size, height: size } : null) }}>
        {initials}
      </div>
      <div style={{ minWidth: 0 }}>
        <div className="n">{name}</div>
        {meta && <div className="m">{meta}</div>}
        {children}
      </div>
    </div>
  );
}

/** Weight tag + category name + meta line. */
export function CategoryCell({ tag, name, meta }: { tag: string; name: ReactNode; meta?: ReactNode }) {
  return (
    <div className="cat">
      <span className="tagk">{tag}</span>
      <div>
        <div className="t">{name}</div>
        {meta && <div className="m">{meta}</div>}
      </div>
    </div>
  );
}
