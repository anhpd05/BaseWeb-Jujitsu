"use client";

import { useEffect, type HTMLAttributes, type ReactNode } from "react";
import { Button, Card } from "@/components/ui";
import { DaiHoiRibbons } from "@/components/patterns/DaiHoiRibbons";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { ApiError } from "@/lib/http";

// Màn trạng thái: loading.tsx, error.tsx, not-found.tsx, màn 403 của AppLayout và các trạng thái
// của AuthProvider trước khi vào khu.

type FrameProps = { standalone?: boolean; title: string; code?: string; children: ReactNode } & Omit<HTMLAttributes<HTMLDivElement>, "title">;

// Khung chung. Trong khu (đã có Sidebar/Topbar và .wrap của AppLayout): thẻ có tiêu đề. standalone = trang không có khung
// khu (gốc app/, màn toàn màn hình, AuthProvider): nền hero Đại hội tràn màn, biểu trưng, dải màu, h1 là tiêu đề;
// bọc .theme-dai-hoi để chỉnh riêng của khung trong dai-hoi.css cũng áp vào. CSS: src/styles/page-states.css.
export function StateFrame({ standalone, title, code, children, ...rest }: FrameProps) {
  // Trong khu: màn trạng thái là nội dung duy nhất của trang nên tiêu đề là h1 (mỗi màn một h1).
  if (!standalone)
    return (
      <div {...rest}>
        <Card>
          <div className="empty">
            <h1 className="t">{title}</h1>
            {children}
          </div>
        </Card>
      </div>
    );
  return (
    <div className="theme-dai-hoi st-page" {...rest}>
      <DaiHoiRibbons className="st-ribbons" />
      <div className="st-box">
        <div className="st-brand">
          <span className="brand-chip">
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static emblem, no resize needed */}
            <img {...DAI_HOI_IMG.emblem} />
          </span>
          <b>VIMMA</b>
          <i aria-hidden="true" />
          <span>Hệ thống thi đấu Jujitsu</span>
        </div>
        {code && (
          <p className="st-code" aria-hidden="true">
            {code}
          </p>
        )}
        <h1 className="st-title">{title}</h1>
        <div className="st-body">{children}</div>
      </div>
    </div>
  );
}

// Màn chờ lúc chuyển trang (loading.tsx); role="status" để trình đọc màn hình báo đang tải.
export function PageLoading({ standalone }: { standalone?: boolean }) {
  return (
    <StateFrame standalone={standalone} title="Đang tải trang…" role="status" aria-live="polite">
      Màn hình đang được chuẩn bị, chờ một chút.
    </StateFrame>
  );
}

// Màn lỗi lúc chạy (error.tsx): câu tiếng Việt, mã lỗi để đối chiếu log server, nút Thử lại vẽ lại phần bị lỗi.
// Chỉ hiện message của ApiError (đã là câu tiếng Việt an toàn); lỗi khác có thể là câu kỹ thuật tiếng Anh nên ẩn.
export function PageError({ error, retry, standalone }: { error: unknown; retry: () => void; standalone?: boolean }) {
  // Chưa có dịch vụ thu lỗi: ghi ra console để còn xem được khi debug.
  useEffect(() => {
    console.error(error);
  }, [error]);
  const message = error instanceof ApiError ? error.message : "Đã có lỗi khi hiển thị màn hình này.";
  const digest = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;

  return (
    <StateFrame standalone={standalone} title="Màn hình đang gặp lỗi" role="alert">
      <span>
        {message} Thử lại; nếu vẫn lỗi, tải lại trang hoặc báo nhóm phát triển{digest ? ` (mã lỗi ${digest})` : ""}.
      </span>
      <div className="st-acts">
        <Button variant="primary" icon="refresh" onClick={retry}>
          Thử lại
        </Button>
      </div>
    </StateFrame>
  );
}

// Phần của kết quả useQuery mà queryGate cần; useCurrentEvent cũng trả đủ các trường này.
export interface IQueryState {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  refetch: () => unknown;
}

// Trạng thái tải/lỗi chung cho màn trong khu: có query lỗi → PageError, Thử lại gọi lại các query lỗi; còn query đang tải
// lần đầu → PageLoading; trả null khi mọi query đã có dữ liệu. Dùng isLoading (không phải isPending) vì query bị tắt
// (enabled=false, vd. chưa chọn giải) vẫn isPending mãi. Gọi sau mọi hook của màn: `const gate = queryGate(a, b); if (gate) return gate;`.
export function queryGate(...queries: IQueryState[]): ReactNode {
  const failed = queries.filter((q) => q.isError);
  if (failed.length) return <PageError error={failed[0].error} retry={() => failed.forEach((q) => q.refetch())} />;
  if (queries.some((q) => q.isLoading)) return <PageLoading />;
  return null;
}

// Màn 403 trong khu: tài khoản đã đăng nhập nhưng role chưa được cấp quyền xem màn này; homeHref = màn đầu tiên được phép.
export function PageForbidden({ homeHref }: { homeHref?: string }) {
  return (
    <StateFrame title="Không có quyền xem màn này" role="alert">
      <span>Vai trò của tài khoản chưa được cấp quyền này. Nhờ quản trị cao nhất cấp quyền rồi tải lại trang.</span>
      {homeHref && (
        <Button variant="primary" href={homeHref}>
          Về màn được phép
        </Button>
      )}
    </StateFrame>
  );
}

// Trang 404 (app/not-found.tsx): đường dẫn không khớp màn nào; đưa người dùng về trang đăng nhập hoặc trang công khai.
export function PageNotFound() {
  return (
    <StateFrame standalone title="Không tìm thấy trang" code="404">
      <span>Đường dẫn không đúng hoặc màn hình đã được đổi chỗ.</span>
      <div className="st-acts">
        <Button variant="primary" href="/login">
          Về trang đăng nhập
        </Button>
        <Button href="/lich-thi-dau">Xem lịch thi đấu</Button>
      </div>
    </StateFrame>
  );
}
