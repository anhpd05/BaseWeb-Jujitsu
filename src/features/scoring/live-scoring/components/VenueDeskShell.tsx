"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Badge, Button } from "@/components/ui";
import { setDeskToken } from "@/lib/venue-mode";
import { useDeskToken, useVenueContext, useVenueSocket } from "../hooks";
import { useVenueStatus } from "../socket";
import { DeskGate } from "./DeskGate";

const DESK_SCREENS = [
  ["/headjudge/tournaments", "Chọn sàn"],
  ["/headjudge/scoreSystem", "Bàn điều khiển"],
  ["/headjudge/headJudge", "Trọng tài chính"],
] as const;

/**
 * Khung màn bàn trọng tài chính ở chế độ venue, thay AppLayout (Sidebar, Topbar đọc tài khoản cloud nên mất mạng là
 * hỏng): thanh trên có giải, ngày của gói ngày, trạng thái nối laptop, số lệnh chờ lên cloud và nút rời bàn. Bọc DeskGate
 * và giữ socket vai desk cho các màn bên trong.
 */
export function VenueDeskShell({ children }: { children: ReactNode }) {
  const token = useDeskToken();
  const { data: context } = useVenueContext();
  const { link, outbox } = useVenueStatus();
  useVenueSocket("desk");

  return (
    <div className="app theme-dai-hoi ops">
      <div className="main">
        <div className="topbar">
          <div className="crumbs">
            <span className="c">Laptop sân</span>
            <i className="sep" />
            <span className="c last">{context ? `${context.eventName} · Ngày ${context.day}` : "Chưa có gói ngày"}</span>
          </div>
          {token && (
            <div className="hj-pick">
              {DESK_SCREENS.map(([href, label]) => (
                <Link key={href} href={href} className="btn ghost sm">
                  {label}
                </Link>
              ))}
              <Badge tone={link === "online" ? "ok" : "red"}>{link === "online" ? "Đã nối laptop" : "Mất nối laptop"}</Badge>
              <Badge tone={outbox.error ? "red" : outbox.pending > 0 ? "pending" : "outline"}>
                {outbox.error ? "Lệnh lên cloud bị dừng" : `Chờ lên cloud: ${outbox.pending}`}
              </Badge>
              <Button variant="ghost" size="sm" onClick={() => setDeskToken(null)}>
                Rời bàn
              </Button>
            </div>
          )}
        </div>
        <div className="scroll">
          <div className="wrap">
            <DeskGate>{children}</DeskGate>
          </div>
        </div>
      </div>
    </div>
  );
}
