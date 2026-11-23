"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef, useState } from "react";
import { useSession } from "@/api/gateway";
import { logout } from "@/api/identity/auth";
import { Badge, Icon, IconButton, type BadgeTone } from "@/components/ui";
import { EventPickerModal, EventStatusBadge, useCurrentEvent } from "@/features/competition/events";
import { ChangePasswordModal } from "@/features/identity/auth";
import { initials } from "@/lib/format";
import { homeOf, INTERNAL_AREAS, NAV, ROLE_INFO, type Role } from "@/lib/navigation";

/** Breadcrumbs + current event chip + quick screen search + notifications + account menu (VIMMA design). */
export function Topbar({ role, crumbs, showEvent, note }: { role: Role; crumbs: string[]; showEvent: boolean; note?: { label: string; tone: BadgeTone } }) {
  const { event } = useCurrentEvent();
  const router = useRouter();
  const session = useSession();
  const qc = useQueryClient();
  const [picking, setPicking] = useState(false);
  const [menu, setMenu] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [q, setQ] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  const fallback = ROLE_INFO[role].user;
  const me = session
    ? { name: session.user.fullName, meta: session.user.roles.join(", "), initials: initials(session.user.fullName) || fallback.initials }
    : { name: fallback.name, meta: ROLE_INFO[role].label, initials: fallback.initials };

  const screens = NAV[role].flatMap((g) => g.items);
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
      <div className="crumbs">
        {crumbs.map((c, i) => (
          <Fragment key={i}>
            {i > 0 && <i className="sep" />}
            <span className={i === crumbs.length - 1 ? "c last" : "c"}>{c}</span>
          </Fragment>
        ))}
      </div>
      <div className="tb-right">
        {showEvent && event && (
          <button type="button" className="evpick" onClick={() => setPicking(true)} title="Đổi giải đang làm việc">
            <Icon name="trophySm" />
            <span className="nm">{event.name}</span>
            <EventStatusBadge status={event.status} />
          </button>
        )}
        {note && <Badge tone={note.tone}>{note.label}</Badge>}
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
                  <Link key={r} href={homeOf(r)} className="tb-mi" onClick={() => setMenu(false)}>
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
              <button type="button" className="tb-mi" onClick={() => void logout().finally(() => (qc.clear(), router.push("/login")))}>
                <Icon name="logout" />
                Đăng xuất
              </button>
            </div>
          )}
        </div>
      </div>
      <EventPickerModal open={picking} onClose={() => setPicking(false)} />
      {changingPassword && <ChangePasswordModal onClose={() => setChangingPassword(false)} />}
    </div>
  );
}
