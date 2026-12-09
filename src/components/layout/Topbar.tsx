"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { logout } from "@/api/identity/auth";
import { Icon, IconButton } from "@/components/ui";
import { EventPickerModal, EventStatusBadge, useCurrentEvent } from "@/features/competition/events";
import { ChangePasswordModal } from "@/features/identity/auth";
import { VenueDeskStatus } from "@/features/scoring/live-scoring";
import { initials } from "@/lib/format";
import { firstAllowedScreen, INTERNAL_AREAS, NAV, ROLE_INFO } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";
import { isVenueDesk } from "@/lib/venue-desk";
import { setDeskToken } from "@/lib/venue-mode";
import { useSidebarStore } from "@/store/sidebar";

// Thanh trên của khu đang dùng: đường dẫn trang, giải đang làm việc, tìm nhanh màn hình, thông báo và menu tài khoản
// (đổi khu, đổi mật khẩu, đăng xuất). Khu và tài khoản lấy từ useAuth(). Khu trọng tài chính trên laptop sân: giải lấy
// từ laptop, thoát là rời bàn (xoá token bàn), không hỏi cloud.
export function Topbar({ crumbs, showEvent }: { crumbs: string[]; showEvent: boolean }) {
  const { area: role, user } = useAuth();
  const venueDesk = isVenueDesk(role);
  const { event } = useCurrentEvent(!venueDesk);
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const [menu, setMenu] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [q, setQ] = useState("");
  const { collapsed, toggleCollapsed } = useSidebarStore();
  const menuRef = useRef<HTMLDivElement>(null);

  const fallback = ROLE_INFO[role].user;
  const me = user
    ? { name: user.fullName, meta: user.roles.join(", "), initials: initials(user.fullName) || fallback.initials }
    : { name: fallback.name, meta: ROLE_INFO[role].label, initials: fallback.initials };

  const screens = NAV[role].flatMap((g) => g.items).filter((s) => hasPermission(user, s.perm));
  const jump = () => {
    const k = q.trim().toLowerCase();
    if (!k) return;
    const hit = screens.find((s) => s.label.toLowerCase().includes(k) || s.title.toLowerCase().includes(k));
    if (hit) {
      router.push(`/${role}/${hit.key}`);
      setQ("");
    }
  };

  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => menuRef.current && !menuRef.current.contains(e.target as Node) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  return (
    <div className="topbar">
      <div className="tb-left">
        <button type="button" className="tb-toggle" aria-pressed={collapsed} aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"} title={collapsed ? "Mở rộng menu" : "Thu gọn menu"} onClick={toggleCollapsed}>
          <Icon name={collapsed ? "panelOpen" : "panelClose"} size={18} />
        </button>
        <div className="crumbs">
          {crumbs.map((c, i) => (
            <Fragment key={i}>
              {i > 0 && <i className="sep" />}
              <span className={i === crumbs.length - 1 ? "c last" : "c"}>{c}</span>
            </Fragment>
          ))}
        </div>
      </div>
      <div className="tb-right">
        {venueDesk && <VenueDeskStatus />}
        {!venueDesk && showEvent && event && (
          <button type="button" className="evpick" onClick={() => setPicking(true)} title="Đổi giải đang làm việc">
            <Icon name="trophySm" />
            <span className="nm">{event.name}</span>
            <EventStatusBadge status={event.status} />
          </button>
        )}
        <label className="tb-search">
          <Icon name="search" size={15} />
          <input
            list="tb-screens"
            value={q}
            placeholder="Tìm nhanh màn hình…"
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && jump()}
          />
          <datalist id="tb-screens">
            {screens.map((s) => (
              <option key={s.key} value={s.label} />
            ))}
          </datalist>
        </label>
        <IconButton icon="bell" label="Thông báo (chưa có trung tâm thông báo)" size={38} />
        <div className="tb-me" ref={menuRef}>
          <button type="button" className="tb-av" title={`${me.name} · ${me.meta}`} onClick={() => setMenu((v) => !v)}>
            {me.initials}
          </button>
          {menu && (
            <div className="tb-menu" role="menu">
              <div className="tb-menu-h">
                <b>{me.name}</b>
                <span>{me.meta}</span>
              </div>
              {INTERNAL_AREAS.includes(role) &&
                INTERNAL_AREAS.filter((r) => r !== role).map((r) => (
                  <Link key={r} href={firstAllowedScreen(r, user)} className="tb-mi" onClick={() => setMenu(false)}>
                    <Icon name="chevron" />
                    Chuyển sang khu {ROLE_INFO[r].label}
                  </Link>
                ))}
              {INTERNAL_AREAS.includes(role) && (
                <button type="button" className="tb-mi" onClick={() => (setMenu(false), setChangingPassword(true))}>
                  <Icon name="key" />
                  Đổi mật khẩu
                </button>
              )}
              <button type="button" className="tb-mi" onClick={() => (venueDesk ? setDeskToken(null) : void logout())}>
                <Icon name="logout" />
                {venueDesk ? "Rời bàn" : "Đăng xuất"}
              </button>
            </div>
          )}
        </div>
      </div>
      {/* Bộ chọn giải đọc danh sách giải trên cloud; bàn trên laptop sân dùng giải của gói ngày. */}
      {!venueDesk && <EventPickerModal open={picking} onClose={() => setPicking(false)} />}
      {changingPassword && <ChangePasswordModal onClose={() => setChangingPassword(false)} />}
    </div>
  );
}
