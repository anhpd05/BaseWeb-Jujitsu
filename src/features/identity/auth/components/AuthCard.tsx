import type { ReactNode } from "react";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";

// Thẻ giữa màn đăng nhập / đăng ký: logo Đại hội X, h1 (id để vùng chứa tham chiếu qua aria-labelledby) và câu mô tả.
export function AuthCard({ titleId, title, subtitle, children }: { titleId: string; title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="login-card">
      <span className="login-logo">
        {/* eslint-disable-next-line @next/next/no-img-element -- static brand logo, same markup as the design */}
        <img {...DAI_HOI_IMG.logo} />
      </span>
      <h1 className="login-h1" id={titleId}>
        {title}
      </h1>
      <p className="sub">{subtitle}</p>
      {children}
    </div>
  );
}
