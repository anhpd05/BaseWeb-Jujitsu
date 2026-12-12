"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { confirmLeave } from "@/store/unsaved";
import { useEffect } from "react";
import { listOrders } from "@/api/commerce/shop";
import { logout } from "@/api/identity/auth";
import { leaveDesk } from "@/api/scoring/venue";
import { Icon } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useCurrentEvent } from "@/features/competition/events";
import { useRegistrationSummary } from "@/features/competition/registration";
import { VenueEventCard } from "@/features/scoring/live-scoring";
import { cn } from "@/lib/cn";
import { DAI_HOI_IMG } from "@/lib/dai-hoi-assets";
import { NAV, OPEN_HEADJUDGE_SCREENS, ROLE_INFO } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";
import { isVenueDesk } from "@/lib/venue-desk";
import { useSidebarStore } from "@/store/sidebar";

const LIVE_LABEL = { LIVE: "Trực tiếp", UPCOMING: "Sắp diễn ra", ENDED: "Đã kết thúc" } as const;

// Thanh menu bên trái của khu đang dùng (lấy từ useAuth): logo, nút Thu gọn, menu theo nhóm (bấm tiêu đề nhóm để đóng/mở),
// thẻ giải đang diễn ra, nút Công khai và Thoát. Thu gọn hoặc màn tablet: chỉ còn icon; điện thoại: thanh dưới.
// Khu trọng tài chính trên laptop sân: thẻ giải lấy từ laptop, không có nút Công khai (cần Internet), Thoát là rời bàn.
export function Sidebar({ active }: { active: string }) {
  const { area: role, user } = useAuth();
  const venueDesk = isVenueDesk(role);
  const { event, eventId } = useCurrentEvent(!venueDesk);
  const { collapsed, closedGroups, toggleGroup, hydrate } = useSidebarStore();
  // Nạp trạng thái đã lưu sau khi trang hiện, để lần vẽ đầu giống nhau giữa server và trình duyệt.
  useEffect(() => hydrate(), [hydrate]);
  // Số hồ sơ chờ duyệt trên mục menu; tài khoản không có quyền xem hồ sơ thì không gọi.
  const { data: summary } = useRegistrationSummary(eventId, role === "btc" && hasPermission(user, "REGISTRATIONS_LIST"));
  // Same query key as the shop feature's useOrders, so the list page reuses this fetch. Chỉ gọi khi có quyền xem đơn.
  const { data: orders } = useQuery({ queryKey: ["commerce", "orders"], queryFn: listOrders, enabled: role === "admin" && hasPermission(user, "ORDERS_LIST") });
  const counts: Record<string, number | undefined> = {
    approval: summary?.pendingEntries,
    // Đơn đang chờ BTC: đã thanh toán cần duyệt, hoặc chờ hoàn tiền.
    cmsOrders: orders?.filter((o) => o.status === "PAID" || o.status === "REFUND_PENDING").length,
  };
  // Chỉ giữ mục menu mà tài khoản có quyền; nhóm hết mục thì bỏ.
  const groups = NAV[role]
    .map((g) => ({ ...g, items: g.items.filter((it) => hasPermission(user, it.perm)) }))
    .filter((g) => g.items.length > 0);

  return (
    <aside className={cn("rail", collapsed && "is-collapsed")}>
      <div className="brand">
        <span className="brand-chip">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny static emblem, no resize needed */}
          <img {...DAI_HOI_IMG.emblem} />
        </span>
        <div>
          <b>VIMMA</b>
          <small>{ROLE_INFO[role].label}</small>
        </div>
      </div>
      <nav aria-label="Menu khu làm việc">
        {groups.map((g) => {
          const groupKey = `${role}:${g.group}`;
          const closed = closedGroups.includes(groupKey);
          const itemsId = `navg-${groupKey.replace(/\W+/g, "-")}`;
          // Nhóm đóng chỉ giấu các mục khác; mục đang xem vẫn hiện, số đếm gom lên tiêu đề để không mất chấm báo việc.
          const groupCount = g.items.reduce((sum, it) => sum + (counts[it.key] ?? 0), 0);
          return (
            <div key={g.group} className={cn("navg", closed && "is-closed")}>
              {g.items.length > 1 ? (
                <button type="button" className="gl gl-btn" aria-expanded={!closed} aria-controls={itemsId} onClick={() => toggleGroup(groupKey)}>
                  <span>{g.group}</span>
                  {closed && groupCount > 0 && <span className="cnt">{groupCount}</span>}
                  <Icon name="chevD" size={12} />
                </button>
              ) : (
                <span className="gl">{g.group}</span>
              )}
              <div id={itemsId} className="navg-items">
                {g.items.map((it) => (
                  <Link
                    key={it.key}
                    href={`/${role}/${it.key}`}
                    title={it.title}
                    className={cn("navi", it.key === active && "on")}
                    aria-current={it.key === active ? "page" : undefined}
                    onNavigate={confirmLeave}
                    // Màn chiếu, tablet ở sân: mỗi màn một tab riêng, bàn điều khiển vẫn mở ở tab này.
                    {...(role === "headjudge" && OPEN_HEADJUDGE_SCREENS.includes(it.key) && { target: "_blank", rel: "noopener" })}
                  >
                    <span className="navi-ic">
                      <Icon name={it.icon} />
                    </span>
                    <span className="l">{it.label}</span>
                    {!!counts[it.key] && <span className="cnt">{counts[it.key]}</span>}
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </nav>
      <div className="me">
        {venueDesk && <VenueEventCard />}
        {!venueDesk && event && (
          <div className="livecard" title={event.name}>
            <span className={cn("lv", event.status === "LIVE" && "on")}>
              {event.status === "LIVE" && <i />}
              {LIVE_LABEL[event.status]}
            </span>
            <b>{event.name}</b>
          </div>
        )}
        <div className="me-acts">
          {!venueDesk && (
            <Link href={`/lich-thi-dau${eventId ? `?eventId=${eventId}` : ""}`} className="me-btn" title="Trang công khai" aria-label="Trang công khai">
              <Icon name="globe" size={14} />
              <span className="l">Công khai</span>
            </Link>
          )}
          {/* Chỉ đăng xuất (hoặc rời bàn); AuthProvider thấy mất phiên sẽ xóa cache và chuyển về /login. */}
          <button
            type="button"
            className="me-btn"
            title={venueDesk ? "Rời bàn" : "Đăng xuất"}
            aria-label={venueDesk ? "Rời bàn" : "Đăng xuất"}
            onClick={() => void (venueDesk ? leaveDesk() : logout())}
          >
            <Icon name="logout" size={14} />
            <span className="l">{venueDesk ? "Rời bàn" : "Đăng xuất"}</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
