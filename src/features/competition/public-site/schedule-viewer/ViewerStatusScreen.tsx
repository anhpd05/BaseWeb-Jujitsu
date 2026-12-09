import { CalendarDays } from "lucide-react";
import { cn } from "@/lib/cn";
import { publicPageSeo } from "@/lib/seo";
import type { ViewerTheme } from "./viewer-types";

// Class gốc của Viewer: nền trắng gắn thêm theme-dai-hoi-light để token vai trò (--ground, --ink…) của cây con đổi theo.
export const viewerRootClass = (theme: ViewerTheme) =>
  cn("sv-root min-h-dvh bg-[var(--sv-page)] font-sans text-[color:var(--sv-text)]", theme === "light" && "theme-dai-hoi-light");

// Màn thay cho lịch (đang tải, chưa công bố, lỗi, không có giải): biểu tượng lịch, tiêu đề, các dòng phụ. Không dùng hook
// nên render được ở server (fallback của trang) lẫn client.
export function ViewerStatusScreen({ title, lines, theme = "dark" }: { title: string; lines: string[]; theme?: ViewerTheme }) {
  return (
    <div className={viewerRootClass(theme)} data-theme={theme}>
      <div className="flex min-h-dvh flex-col items-center justify-center gap-2 px-5 text-center" role="status">
        <CalendarDays className="h-8 w-8 text-[color:var(--sv-faint)]" />
        <h1 className="text-[15px] font-medium text-[color:var(--sv-muted)]">{title}</h1>
        {lines.map((line) => (
          <p key={line} className="max-w-[46ch] text-[12px] text-[color:var(--sv-faint)]">
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}

// Màn đang tải: tên và mô tả trang thay vì một dòng "Đang tải", để HTML server (khi BE không trả được dữ liệu lấy sẵn) vẫn
// nói trang là gì với máy tìm kiếm và công cụ AI không chạy JS.
export function ScheduleLoadingScreen({ theme = "dark" }: { theme?: ViewerTheme }) {
  return (
    <ViewerStatusScreen
      theme={theme}
      title="Lịch thi đấu Jujitsu"
      lines={[
        publicPageSeo("/lich-thi-dau").description,
        "Giờ thi đấu dự kiến theo từng sàn, trận đang diễn ra và kết quả thắng thua, tự cập nhật mỗi 5 giây.",
        "Đang tải lịch thi đấu…",
      ]}
    />
  );
}
