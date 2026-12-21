"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { hasAccessTokenCookie } from "@/lib/http";
import { Button, Card, EmptyState, LoadingState, Select } from "@/components/ui";
import { cn } from "@/lib/cn";
import { DAI_HOI_IMG, medalImage } from "@/lib/dai-hoi-assets";
import { formatDate } from "@/lib/format";
import { publicPageSeo } from "@/lib/seo";
import { usePublicEvents, type ResolvedPublicEvent } from "../hooks";

// Mục điều hướng của khán giả; trang giới thiệu giải không thuộc một mục cụ thể.
export type PublicPageKey = "lich" | "bd" | "kq";
// Đường dẫn và nhãn dùng chung trong thanh điều hướng, hero và các nút tắt.
export const PUBLIC_PAGES: Record<PublicPageKey, { path: string; label: string }> = {
  lich: { path: "/lich-thi-dau", label: "Lịch thi đấu" },
  bd: { path: "/bang-dau", label: "Bảng đấu" },
  kq: { path: "/ket-qua", label: "Kết quả" },
};

/** Path of a public page, carrying the event the visitor is looking at (none = the default public event). */
export const withEvent = (path: string, eventId: string | null | undefined) => (eventId ? `${path}?eventId=${eventId}` : path);

// Cookie không phát sự kiện khi đổi; đọc lại mỗi lần vẽ là đủ cho thanh tiêu đề.
const noSubscribe = () => () => {};

// Thanh đầu chung cho khán giả: nhận diện VIMMA, các trang của giải, bộ chọn giải và lối đăng nhập.
function PublicBar({ page, eventId }: { page?: PublicPageKey; eventId: string | null }) {
  const router = useRouter();
  // Không có eventId thì trang đang hiện giải mặc định; ô chọn hiện đúng giải đó thay vì "Chưa chọn giải".
  const { data: events, isError } = usePublicEvents();
  const selected = eventId ?? events?.[0]?.id ?? "";
  const options = events?.map((e) => ({ value: e.id, label: e.name })) ?? [];
  if (!options.some((o) => o.value === selected)) {
    const label = isError ? "Không tải được danh sách giải" : !events ? "Đang tải giải…" : options.length ? "Chọn giải khác" : "Chưa có giải công khai";
    options.unshift({ value: selected, label });
  }
  // Trang công khai không có AuthProvider: đọc cookie access token. Server không đọc được cookie JS nên coi như chưa đăng nhập.
  const signedIn = useSyncExternalStore(noSubscribe, hasAccessTokenCookie, () => false);
  return (
    <header className="pub-bar">
      <Link href={withEvent(PUBLIC_PAGES.lich.path, eventId)} className="pub-logo">
        {/* eslint-disable-next-line @next/next/no-img-element -- static brand icon (293px PNG) drawn at 38px */}
        <img {...DAI_HOI_IMG.jujitsu} alt="" />
        <b>VIMMA</b>
      </Link>
      <nav className="pub-nav" aria-label="Các trang của giải">
        {(Object.keys(PUBLIC_PAGES) as PublicPageKey[]).map((p) => (
          <Link key={p} href={withEvent(PUBLIC_PAGES[p].path, eventId)} aria-current={p === page ? "page" : undefined}>
            {PUBLIC_PAGES[p].label}
          </Link>
        ))}
      </nav>
      <div className="pub-tools">
        <Select
          className="pub-ev"
          aria-label="Chọn giải"
          value={selected}
          disabled={!events?.length}
          onChange={(e) => {
            const id = e.target.value;
            if (id) router.push(page ? withEvent(PUBLIC_PAGES[page].path, id) : `/giai/${encodeURIComponent(id)}`);
          }}
          options={options}
        />
        {/* Khán giả không có phiên: chỉ hiện Đăng nhập. Ẩn nút chỉ là giao diện, proxy vẫn chặn /btc khi chưa đăng nhập. */}
        {signedIn ? (
          <Button variant="ghost" icon="back" href="/btc/dash" className="pub-login">
            Về bàn điều hành
          </Button>
        ) : (
          <Button icon="key" href="/login" className="pub-login">
            Đăng nhập
          </Button>
        )}
      </div>
    </header>
  );
}

// Chân trang chung: tên giải đang xem, lối tới 3 trang công khai và dòng bản quyền.
function PublicFooter({ eventId }: { eventId: string | null }) {
  const { data: events } = usePublicEvents();
  const eventName = (eventId ? events?.find((e) => e.id === eventId) : events?.[0])?.name;
  return (
    <footer className="pub-foot">
      <div className="pub-wrap pub-foot-in">
        <b className="pub-foot-name">{eventName ?? "VIMMA"}</b>
        <nav className="pub-foot-nav" aria-label="Liên kết cuối trang">
          {(Object.keys(PUBLIC_PAGES) as PublicPageKey[]).map((p) => (
            <Link key={p} href={withEvent(PUBLIC_PAGES[p].path, eventId)}>
              {PUBLIC_PAGES[p].label}
            </Link>
          ))}
        </nav>
        <small className="pub-foot-copy">{`© ${new Date().getFullYear()} VIMMA. Bảo lưu mọi quyền.`}</small>
      </div>
    </footer>
  );
}

/** Auto-refresh indicator in the hero: the data reloads every 5 s while the tab is visible. */
export function SyncBox({ tick }: { tick: number }) {
  return (
    <div className="syncbox">
      <span className="dot-live" aria-hidden="true" />
      <div>
        <b>Tự động cập nhật</b>
        <span>{`Làm mới sau ${5 - (tick % 5)} giây`}</span>
      </div>
    </div>
  );
}

// Băng tiêu đề: h1, giải đang xem hoặc mô tả; chỉ hiện trạng thái và số liệu khi có dữ liệu.
export function PublicHero({ title, event, subtitle, tick, status, stats }: {
  title: string;
  event?: { name: string; startTime: string; locationName: string };
  subtitle?: string;
  /** Seconds since the page opened; omit to hide the auto-refresh box (notices). */
  tick?: number;
  status?: ReactNode;
  stats?: [label: string, value: ReactNode][];
}) {
  return (
    <div className="pub-hero">
      <div className="pub-wrap pb-hero">
        <div className="pb-hero-main">
          {status}
          <h1 className="h1">{title}</h1>
          {event && (
            <>
              <p className="pb-hero-ev">{event.name}</p>
              <p className="pb-hero-meta">{`${formatDate(event.startTime)} · ${event.locationName}`}</p>
            </>
          )}
          {subtitle && <p className="pb-hero-meta">{subtitle}</p>}
        </div>
        {tick != null && <SyncBox tick={tick} />}
        {stats && (
          <div className="kq-sum">
            {stats.map(([label, value]) => (
              <div key={label}>
                <b>{value}</b>
                <span>{label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Giữ tiêu đề và giới thiệu của trang trong lúc tải để cả khán giả và máy tìm kiếm biết nội dung trang.
export function PublicLoading({ page, event }: { page: PublicPageKey; event?: { name: string; startTime: string; locationName: string } }) {
  const { label, path } = PUBLIC_PAGES[page];
  return (
    <>
      <PublicHero title={label} event={event} />
      <div className="pub-wrap pb-body">
        <Card>
          <LoadingState label={`Đang tải ${label.toLowerCase()}…`} />
          <p className="pb-load-note">{publicPageSeo(path).description}</p>
        </Card>
      </div>
    </>
  );
}

/** A page-level notice (no event, unknown event, not published yet…) under the normal hero, always with a way forward. */
export function PublicNotice({ page, event, title, actions, children }: {
  page: PublicPageKey;
  event?: { name: string; startTime: string; locationName: string };
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <PublicHero title={PUBLIC_PAGES[page].label} event={event} />
      <div className="pub-wrap pb-body">
        <Card>
          <EmptyState title={title}>
            {children}
            {actions && <div className="pb-acts">{actions}</div>}
          </EmptyState>
        </Card>
      </div>
    </>
  );
}

// Nội dung thay thế khi chưa tải xong, tải lỗi, không có giải công khai hoặc không tìm thấy giải.
export function PublicEventNotice({ page, state }: { page: PublicPageKey; state: ResolvedPublicEvent }) {
  const { events, notFound, noEvent, loadFailed, retry } = state;
  const reload = (
    <Button variant="primary" icon="refresh" onClick={retry}>
      Thử lại
    </Button>
  );
  if (loadFailed) {
    return (
      <PublicNotice page={page} title="Không tải được dữ liệu" actions={reload}>
        Kiểm tra kết nối mạng rồi thử lại.
      </PublicNotice>
    );
  }
  if (noEvent) {
    return (
      <PublicNotice page={page} title="Chưa có giải công khai" actions={reload}>
        {`${PUBLIC_PAGES[page].label} sẽ hiện ở đây khi Ban tổ chức mở một giải cho khán giả.`}
      </PublicNotice>
    );
  }
  if (notFound) {
    return (
      <PublicNotice
        page={page}
        title="Không tìm thấy giải"
        actions={
          events.length > 0 ? (
            <Button variant="primary" href={PUBLIC_PAGES[page].path}>
              Xem giải khác
            </Button>
          ) : (
            reload
          )
        }
      >
        Đường dẫn này trỏ tới một giải không tồn tại hoặc chưa công khai.
      </PublicNotice>
    );
  }
  return <PublicLoading page={page} />;
}

/** Medal picture of a rank; decorative, the rank or medal name always sits beside it. */
export function PublicMedal({ rank, width, className }: { rank: 1 | 2 | 3; width: number; className?: string }) {
  const m = medalImage(rank, "front");
  return (
    // eslint-disable-next-line @next/next/no-img-element -- decorative static medal PNG, drawn at or below its native size
    <img className={cn("pb-medal", className)} src={m.src} width={width} height={Math.round((width * m.height) / m.width)} alt="" />
  );
}

// Khung chung của lịch, bảng đấu, kết quả và trang giới thiệu; màn lịch có thêm biến thể nền.
export function PublicPage({ page, eventId, children, className, theme }: {
  page?: PublicPageKey;
  eventId: string | null;
  children: ReactNode;
  className?: string;
  theme?: "light" | "dark";
}) {
  return (
    <div className={cn("pub theme-dai-hoi", className)} data-theme={theme}>
      <PublicBar page={page} eventId={eventId} />
      <main>{children}</main>
      <PublicFooter eventId={eventId} />
    </div>
  );
}
