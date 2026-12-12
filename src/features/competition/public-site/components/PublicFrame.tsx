"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSyncExternalStore, type ReactNode } from "react";
import { hasAccessTokenCookie } from "@/lib/http";
import { Alert, Button, Card, EmptyState } from "@/components/ui";
import { cn } from "@/lib/cn";
import { DAI_HOI_IMG, medalImage } from "@/lib/dai-hoi-assets";
import { formatDate } from "@/lib/format";
import { useResolvedPublicEvent, type ResolvedPublicEvent } from "../hooks";

export type PublicPageKey = "lich" | "bd" | "kq";
export const PUBLIC_PAGES: Record<PublicPageKey, { path: string; label: string }> = {
  lich: { path: "/lich-thi-dau", label: "Lịch thi đấu" },
  bd: { path: "/bang-dau", label: "Bảng đấu" },
  kq: { path: "/ket-qua", label: "Kết quả" },
};

/** Path of a public page, carrying the event the visitor is looking at (none = the default public event). */
export const withEvent = (path: string, eventId: string | null | undefined) => (eventId ? `${path}?eventId=${eventId}` : path);

// Cookie không phát sự kiện khi đổi; đọc lại mỗi lần vẽ là đủ cho thanh tiêu đề.
const noSubscribe = () => () => {};

/** Header of the spectator pages: Đại hội X emblem, page links, event switcher and the two staff exits. */
export function PublicBar({ page }: { page: PublicPageKey }) {
  const router = useRouter();
  const eventId = useSearchParams().get("eventId");
  // Không có ?eventId thì trang đang hiện giải mặc định; ô chọn hiện đúng giải đó thay vì "Chưa chọn giải".
  const { events, event } = useResolvedPublicEvent(eventId);
  // Trang công khai không có AuthProvider: đọc cookie access token. Server không đọc được cookie JS nên coi như chưa đăng nhập.
  const signedIn = useSyncExternalStore(noSubscribe, hasAccessTokenCookie, () => false);
  return (
    <header className="pub-bar">
      <Link href={withEvent(PUBLIC_PAGES.lich.path, eventId)} className="pub-logo">
        <span className="brand-chip">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static emblem, no resize needed */}
          <img {...DAI_HOI_IMG.emblem} />
        </span>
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
        <select
          className="inp pub-ev"
          aria-label="Chọn giải"
          value={eventId ?? event?.id ?? ""}
          onChange={(e) => router.push(withEvent(PUBLIC_PAGES[page].path, e.target.value || null))}
        >
          {!events.length && <option value="">Chưa có giải công khai</option>}
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <div className="pub-acts">
          {/* Khán giả không có phiên: chỉ hiện Đăng nhập. Ẩn nút chỉ là giao diện, proxy vẫn chặn /btc khi chưa đăng nhập. */}
          {signedIn ? (
            <Button variant="ghost" icon="back" href="/btc/dash">
              <span className="pub-btn-t">Về bàn điều hành</span>
            </Button>
          ) : (
            <Button icon="key" href="/login">
              Đăng nhập
            </Button>
          )}
        </div>
      </div>
    </header>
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

/** Navy hero of a spectator page: h1 = the page name, then the event, optional status badge and number strip. */
export function PublicHero({ page, event, tick, status, stats }: {
  page: PublicPageKey;
  event?: { name: string; startTime: string; locationName: string };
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
          <h1 className="h1">{PUBLIC_PAGES[page].label}</h1>
          {event && (
            <>
              <p className="pb-hero-ev">{event.name}</p>
              <p className="pb-hero-meta">{`${formatDate(event.startTime)} · ${event.locationName}`}</p>
            </>
          )}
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
      <PublicHero page={page} event={event} />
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

/** Notice for the event-level states shared by the three pages; null when an event is ready to show. */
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
  return null;
}

/** Inline error for a section whose data failed to load. */
export const PublicLoadError = ({ onRetry }: { onRetry: () => void }) => (
  <Alert
    tone="err"
    action={
      <Button size="sm" icon="refresh" onClick={onRetry}>
        Thử lại
      </Button>
    }
  >
    Không tải được dữ liệu. Kiểm tra kết nối mạng rồi thử lại.
  </Alert>
);

/** Medal picture of a rank; decorative, the rank or medal name always sits beside it. */
export function PublicMedal({ rank, width, className }: { rank: 1 | 2 | 3; width: number; className?: string }) {
  const m = medalImage(rank, "front");
  return (
    // eslint-disable-next-line @next/next/no-img-element -- decorative static medal PNG, drawn at or below its native size
    <img className={cn("pb-medal", className)} src={m.src} width={width} height={Math.round((width * m.height) / m.width)} alt="" />
  );
}

export const PublicPage = ({ children }: { children: ReactNode }) => <div className="pub theme-dai-hoi">{children}</div>;
