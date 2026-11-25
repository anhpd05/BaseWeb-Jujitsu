"use client";

import { useEffect, type HTMLAttributes, type ReactNode } from "react";
import { Button, Card, EmptyState } from "@/components/ui";
import { ApiError } from "@/lib/http";

// Màn trạng thái: loading.tsx, error.tsx, not-found.tsx (docs/ui-rules.md mục 2) và màn 403 của AppLayout.

// Khung chung: trong khu (đã có Sidebar/Topbar và .wrap của AppLayout) chỉ cần thẻ; standalone = trang không có khung
// khu (gốc app/, trang công khai, /login) nên tự căn lề như thẻ trạng thái của AuthProvider.
function StateFrame({ standalone, children, ...rest }: { standalone?: boolean; children: ReactNode } & HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={standalone ? "wrap" : undefined} style={standalone ? { paddingTop: 80 } : undefined} {...rest}>
      <Card>{children}</Card>
    </div>
  );
}

// Màn chờ lúc chuyển trang (loading.tsx); role="status" để trình đọc màn hình báo đang tải.
export function PageLoading({ standalone }: { standalone?: boolean }) {
  return (
    <StateFrame standalone={standalone} role="status" aria-live="polite">
      <EmptyState title="Đang tải trang…">Màn hình đang được chuẩn bị, chờ một chút.</EmptyState>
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
    <StateFrame standalone={standalone} role="alert">
      <EmptyState title="Màn hình đang gặp lỗi">
        <span>
          {message} Thử lại; nếu vẫn lỗi, tải lại trang hoặc báo nhóm phát triển{digest ? ` (mã lỗi ${digest})` : ""}.
        </span>
        <Button variant="primary" icon="refresh" onClick={retry}>
          Thử lại
        </Button>
      </EmptyState>
    </StateFrame>
  );
}

// Màn 403 trong khu: tài khoản đã đăng nhập nhưng role chưa được cấp quyền xem màn này; homeHref = màn đầu tiên được phép.
export function PageForbidden({ homeHref }: { homeHref?: string }) {
  return (
    <StateFrame role="alert">
      <EmptyState title="Không có quyền xem màn này">
        <span>Vai trò của tài khoản chưa được cấp quyền này. Nhờ quản trị cao nhất cấp quyền rồi tải lại trang.</span>
        {homeHref && (
          <Button variant="primary" href={homeHref}>
            Về màn được phép
          </Button>
        )}
      </EmptyState>
    </StateFrame>
  );
}

// Trang 404 (app/not-found.tsx): đường dẫn không khớp màn nào; đưa người dùng về trang đăng nhập hoặc trang công khai.
export function PageNotFound() {
  return (
    <StateFrame standalone>
      <EmptyState title="Không tìm thấy trang">
        <span>Đường dẫn không đúng hoặc màn hình đã được đổi chỗ.</span>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
          <Button variant="primary" href="/login">
            Về trang đăng nhập
          </Button>
          <Button href="/lich-thi-dau">Xem lịch thi đấu</Button>
        </div>
      </EmptyState>
    </StateFrame>
  );
}
