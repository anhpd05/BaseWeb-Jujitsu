"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { listOrders } from "@/api/commerce/shop";
import { getDashboardSummary } from "@/api/competition/dashboard";
import { logout } from "@/api/identity/auth";
import { Icon } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useCurrentEvent } from "@/features/competition/events";
import { cn } from "@/lib/cn";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { DAI_HOI_AREAS, NAV, ROLE_INFO } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";

const LIVE_LABEL = { LIVE: "Trực tiếp", UPCOMING: "Sắp diễn ra", ENDED: "Đã kết thúc" } as const;

// Thanh menu bên trái của khu đang dùng (lấy từ useAuth): logo, menu theo nhóm, thẻ giải đang diễn ra, nút Công khai và
// Thoát. Máy tính bảng chỉ còn icon, điện thoại thành thanh dưới.
export function Sidebar({ active }: { active: string }) {
  const { area: role, user } = useAuth();
  const { event, eventId } = useCurrentEvent();
  const { data: summary } = useQuery({
    queryKey: ["dashboard", eventId],
    queryFn: () => getDashboardSummary(eventId),
    enabled: role === "btc" && !!eventId,
  });
  // Same query key as the shop feature's useOrders, so the list page reuses this fetch.
  const { data: orders } = useQuery({ queryKey: ["commerce", "orders"], queryFn: listOrders, enabled: role === "admin" });
  const counts: Record<string, number | undefined> = {
    approval: summary?.pendingEntries,
    cmsOrders: orders?.filter((o) => o.status === "PENDING_PAYMENT").length,
  };
  // Chỉ giữ mục menu mà tài khoản có quyền; nhóm hết mục thì bỏ.
  const groups = NAV[role]
    .map((g) => ({ ...g, items: g.items.filter((it) => hasPermission(user, it.perm)) }))
    .filter((g) => g.items.length > 0);

  return (
    <aside className="rail">
      <div className="brand">
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logo, same markup as the design */}
        {DAI_HOI_AREAS.includes(role) ? <span className="brand-chip"><img {...DAI_HOI_IMG.emblem} /></span> : <img src="/assets/logo-jujitsu-trong-suot.png" alt="ViMMA" />}
        <div>
          <b>VIMMA</b>
          <small>{ROLE_INFO[role].label}</small>
        </div>
      </div>
      <nav>
        {groups.map((g) => (
          <div key={g.group} className="navg">
            <span className="gl">{g.group}</span>
            {g.items.map((it) => (
              <Link key={it.key} href={`/${role}/${it.key}`} title={it.title} className={cn("navi", it.key === active && "on")}>
                <span style={{ display: "flex" }}>
                  <Icon name={it.icon} />
                </span>
                <span className="l">{it.label}</span>
                {!!counts[it.key] && <span className="cnt">{counts[it.key]}</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="me">
        {event && (
          <div className="livecard" title={event.name}>
            <span className={cn("lv", event.status === "LIVE" && "on")}>
              {event.status === "LIVE" && <i />}
              {LIVE_LABEL[event.status]}
            </span>
            <b>{event.name}</b>
          </div>
        )}
        <div className="me-acts">
          <Link href={`/lich-thi-dau${eventId ? `?eventId=${eventId}` : ""}`} className="me-btn" title="Trang công khai">
            <Icon name="globe" size={14} />
            <span className="l">Công khai</span>
          </Link>
          {/* Chỉ đăng xuất; AuthProvider thấy mất phiên sẽ xóa cache và chuyển về /login (một lần điều hướng). */}
          <button type="button" className="me-btn" title="Đăng xuất" onClick={() => void logout()}>
            <Icon name="logout" size={14} />
            <span className="l">Thoát</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
