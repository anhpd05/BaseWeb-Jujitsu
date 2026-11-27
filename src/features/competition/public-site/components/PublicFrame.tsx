"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Button, Card, EmptyState } from "@/components/ui";
import { cn } from "@/lib/cn";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { useResolvedPublicEvent } from "../hooks";

type Page = "lich" | "bd" | "kq";
const PAGES: Record<Page, { path: string; label: string }> = {
  lich: { path: "/lich-thi-dau", label: "Lịch thi đấu" },
  bd: { path: "/bang-dau", label: "Bảng đấu" },
  kq: { path: "/ket-qua", label: "Kết quả" },
};

/** Header bar of the spectator pages: Đại hội X emblem, page nav in the middle, event switcher + exits on the right. */
export function PublicBar({ page }: { page: Page }) {
  const router = useRouter();
  const eventId = useSearchParams().get("eventId");
  // Không có ?eventId thì trang đang hiện giải mặc định; ô chọn hiện đúng giải đó thay vì "Chưa chọn giải".
  const { events, event } = useResolvedPublicEvent(eventId);
  const go = (path: string, id: string | null) => router.push(id ? `${path}?eventId=${id}` : path);
  return (
    <div className="pub-bar">
      <Link href={eventId ? `/lich-thi-dau?eventId=${eventId}` : "/lich-thi-dau"} className="pub-logo">
        <span className="brand-chip">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static emblem, no resize needed */}
          <img {...DAI_HOI_IMG.emblem} />
        </span>
        <b>VIMMA</b>
      </Link>
      <nav className="pub-nav">
        {(Object.keys(PAGES) as Page[]).map((p) => (
          <button key={p} type="button" className={cn(p === page && "on")} onClick={() => go(PAGES[p].path, eventId)}>
            {PAGES[p].label}
          </button>
        ))}
      </nav>
      <div className="row" style={{ gap: 8 }}>
        <select className="inp pub-ev" value={eventId ?? event?.id ?? ""} onChange={(e) => go(PAGES[page].path, e.target.value || null)} title="Chọn giải">
          {!events.length && <option value="">Chưa có giải công khai</option>}
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <Button variant="ghost" icon="back" onClick={() => router.push("/btc/dash")}>
          Về bàn điều hành
        </Button>
        <Button variant="primary" icon="key" onClick={() => router.push("/login")}>
          Đăng nhập
        </Button>
      </div>
    </div>
  );
}

/** "Cập nhật 09:30:12 · Cập nhật N giây nữa" box in the hero. */
export function SyncBox({ tick }: { tick: number }) {
  const sec = tick % 60;
  const min = 30 + (Math.floor(tick / 60) % 30);
  return (
    <div className="syncbox">
      <span className="dot-live" />
      <div>
        <b>{`Cập nhật 09:${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}`}</b>
        <span>{`Cập nhật ${5 - (tick % 5)} giây nữa · tạm dừng khi tab ẩn`}</span>
      </div>
    </div>
  );
}

/** A page-level notice (no event, unknown event…) with the page heading in the hero, so the page still has its h1. */
export function PublicNotice({ heading, title, children }: { heading: string; title: string; children: ReactNode }) {
  return (
    <>
      <div className="pub-hero">
        <div className="pub-wrap">
          <h1 className="h1" style={{ color: "var(--ink)", fontSize: 58 }}>
            {heading}
          </h1>
        </div>
      </div>
      <div className="pub-wrap">
        <Card>
          <EmptyState title={title}>{children}</EmptyState>
        </Card>
      </div>
    </>
  );
}

export const PublicPage = ({ children }: { children: ReactNode }) => <div className="pub theme-dai-hoi">{children}</div>;
