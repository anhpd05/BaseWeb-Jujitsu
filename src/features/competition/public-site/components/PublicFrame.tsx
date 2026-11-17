"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";

type Page = "lich" | "bd" | "kq";
const PAGES: Record<Page, { path: string; label: string; title: string }> = {
  lich: { path: "/lich-thi-dau", label: "Lịch", title: "VIMMA · LỊCH THI ĐẤU" },
  bd: { path: "/bang-dau", label: "Bảng đấu", title: "VIMMA · BẢNG ĐẤU" },
  kq: { path: "/ket-qua", label: "Kết quả", title: "VIMMA · KẾT QUẢ" },
};

/** Header bar shared by the spectator pages: event link switcher (demo of the ?eventId contract), cross links, exit. */
export function PublicBar({ page }: { page: Page }) {
  const router = useRouter();
  const eventId = useSearchParams().get("eventId");
  const go = (path: string, id: string | null) => router.push(id ? `${path}?eventId=${id}` : path);
  const chip = (label: string, id: string | null) => (
    <button key={label} type="button" className={cn("chip", eventId === id && "on")} onClick={() => go(PAGES[page].path, id)}>
      {label}
    </button>
  );
  return (
    <div className="pub-bar">
      <div className="row">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logo, same markup as the design */}
        <img src="/assets/logo-jujitsu-trong-suot.png" alt="ViMMA" style={{ width: 30 }} />
        <b style={{ fontFamily: "var(--f-display)", letterSpacing: ".1em", fontWeight: 700 }}>{PAGES[page].title}</b>
      </div>
      <div className="row">
        <div className="chips">
          {chip("?eventId=EV01", "EV01")}
          {chip(page === "lich" ? "?eventId=EV02 (chưa chốt)" : "?eventId=EV02", "EV02")}
          {chip("Không có eventId", null)}
        </div>
        {(Object.keys(PAGES) as Page[])
          .filter((p) => p !== page)
          .map((p) => (
            <Button key={p} variant="ghost" size="sm" onClick={() => go(PAGES[p].path, eventId)}>
              {PAGES[p].label}
            </Button>
          ))}
        <Button variant="ghost" size="sm" onClick={() => (window.history.length > 1 ? router.back() : router.push("/login"))}>
          Thoát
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

export const PublicPage = ({ children }: { children: ReactNode }) => <div className="pub">{children}</div>;
