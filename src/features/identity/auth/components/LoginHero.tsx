"use client";

import { usePublicEvents } from "@/features/competition/public-site";
import { formatDate } from "@/lib/format";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { DaiHoiRibbons } from "@/components/patterns";

// Nửa trái của màn đăng nhập (băng Đại hội X, tên giải đang diễn ra, huy hiệu Jujitsu); dùng chung cho /login và
// /judge/login. Không có giải công khai thì hiện câu giới thiệu hệ thống.
export function LoginHero() {
  const { data: events = [] } = usePublicEvents();
  const ev = events[0];
  return (
    <section className="login-hero" aria-label="Đại hội Thể thao toàn quốc lần thứ X - 2026, môn Jujitsu">
      <DaiHoiRibbons className="login-ribbons" />
      <div className="login-brand">
        <b>VIMMA</b>
        <i aria-hidden="true" />
        <span>Hệ thống thi đấu Jujitsu</span>
      </div>
      <div className="login-body">
        <div>
          <span className="login-live">
            {ev && <i className="dot-live" aria-hidden="true" />}
            {ev ? "Giải đang diễn ra" : "Quản lý giải đấu"}
          </span>
          <p className="login-title">
            <span className="login-t1">Đại hội</span>
            <span className="login-t2">Thể thao toàn quốc</span>
            <span className="login-t3">Lần thứ X - 2026</span>
          </p>
          <p className="login-ev">
            {ev ? (
              <>
                <b>{ev.name}</b>
                <i aria-hidden="true" />
                <span>{formatDate(ev.startTime)}</span>
                <i aria-hidden="true" />
                <span>{ev.locationName}</span>
              </>
            ) : (
              "Quản lý giải, đăng ký VĐV, sơ đồ, lịch sàn và kết quả cho giải Jujitsu."
            )}
          </p>
        </div>
        <figure className="login-badge">
          <div className="login-badge-disc">
            {/* eslint-disable-next-line @next/next/no-img-element -- static brand icon (293px PNG), no resize needed */}
            <img {...DAI_HOI_IMG.jujitsu} fetchPriority="high" />
          </div>
          <figcaption>
            <strong>Jujitsu</strong>
            <small>Môn thi đấu tại Đại hội X</small>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
