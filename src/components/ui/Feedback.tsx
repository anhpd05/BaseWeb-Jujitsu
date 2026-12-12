import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "./Button";
import { Card } from "./Card";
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

// Nội dung chính đang tải: đặt trong Card (thay bảng/lưới) để PageHeader vẫn hiện, không để trang trắng hay báo "chưa có"
// khi dữ liệu chưa về. role="status" để trình đọc màn hình báo đang tải.
export function LoadingState({ label = "Đang tải dữ liệu…" }: { label?: string }) {
  return (
    <div className="empty is-loading" role="status" aria-live="polite">
      <span className="spin" aria-hidden="true" />
      {label}
    </div>
  );
}

// Không tải được nội dung chính: thẻ báo lỗi một câu và nút Thử lại (gọi refetch). `what` là thứ không tải được
// ("danh sách VĐV"); `children` thay cả câu khi cần nói rõ hơn (id sai, đã bị xóa).
export function ErrorState({ what = "dữ liệu", onRetry, children }: { what?: string; onRetry?: () => void; children?: ReactNode }) {
  return (
    <Card>
      <Alert
        tone="err"
        action={
          onRetry && (
            <Button size="sm" icon="refresh" onClick={onRetry}>
              Thử lại
            </Button>
          )
        }
      >
        {children ?? <>Không tải được {what}. Kiểm tra kết nối rồi thử lại.</>}
      </Alert>
    </Card>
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
