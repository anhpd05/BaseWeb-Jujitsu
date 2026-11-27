import type { ReactNode } from "react";

/** Màn toàn màn hình của trọng tài chính (trình chiếu, quan sát, tablet): bật token theme Đại hội X, không tạo hộp. */
export default function Layout({ children }: { children: ReactNode }) {
  return <div className="theme-dai-hoi dh-scope">{children}</div>;
}
