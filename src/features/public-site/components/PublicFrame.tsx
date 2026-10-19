"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";

type Page = "lich" | "kq";
const PATH: Record<Page, string> = { lich: "/lich-thi-dau", kq: "/ket-qua" };

/** Header bar shared by the two spectator pages: event link switcher (demo of the ?eventId contract), cross link, exit. */
export function PublicBar({ page }: { page: Page }) {
  const router = useRouter();
  const eventId = useSearchParams().get("eventId");
  const other: Page = page === "lich" ? "kq" : "lich";
  const go = (path: string, id: string | null) => router.push(id ? `${path}?eventId=${id}` : path);
  const chip = (label: string, id: string | null) => (
    <button key={label} type="button" className={cn("chip", eventId === id && "on")} onClick={() => go(PATH[page], id)}>
      {label}
    </button>
  );
  return (
    <div className="pub-bar">
      <div className="row">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logo, same markup as the design */}
        <img src="/assets/logo-jujitsu-trong-suot.png" alt="ViMMA" style={{ width: 30 }} />
        <b style={{ fontFamily: "var(--f-display)", letterSpacing: ".1em", fontWeight: 700 }}>{page === "lich" ? "VIMMA · LỊCH THI ĐẤU" : "VIMMA · KẾT QUẢ"}</b>
      </div>
      <div className="row">
        <div className="chips">
          {chip("?eventId=EV01", "EV01")}
          {chip(page === "lich" ? "?eventId=EV02 (chưa chốt)" : "?eventId=EV02", "EV02")}
          {chip("Không có eventId", null)}
        </div>
        <Button variant="ghost" size="sm" onClick={() => go(PATH[other], eventId)}>
          {page === "lich" ? "Kết quả" : "Lịch"}
        </Button>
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
