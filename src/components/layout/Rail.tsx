"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSession } from "@/api/gateway";
import { logout } from "@/api/identity/auth";
import { Icon } from "@/components/ui";
import { ChangePasswordModal } from "@/features/identity/auth";
import { cn } from "@/lib/cn";
import { initials } from "@/lib/format";
import { homeOf, INTERNAL_AREAS, NAV, ROLE_INFO, type Role } from "@/lib/navigation";

/** Dark left sidebar (bottom bar on phones, via CSS). */
export function Rail({ role, active }: { role: Role; active: string }) {
  const router = useRouter();
  const session = useSession();
  const qc = useQueryClient();
  const fallback = ROLE_INFO[role].user;
  const user = session ? { name: `${session.user.fullName} · ${session.user.roles.join(", ")}`, initials: initials(session.user.fullName) || fallback.initials } : fallback;
  const [changingPassword, setChangingPassword] = useState(false);
  return (
    <aside className="rail">
      <div className="brand" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "18px 0 14px" }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- tiny static logo, same markup as the design */}
        <img src="/assets/logo-jujitsu-trong-suot.png" alt="ViMMA" style={{ width: 38, height: "auto", display: "block" }} />
        <div style={{ fontFamily: "var(--f-display)", fontSize: 13, letterSpacing: ".14em", color: "var(--paper)", fontWeight: 700 }}>VIMMA</div>
      </div>
      <nav>
        {NAV[role].map((g) => (
          <div key={g.group} className="navg">
            {g.items.map((it) => (
              <Link key={it.key} href={`/${role}/${it.key}`} title={it.label} className={cn("navi", it.key === active && "on")}>
                <span style={{ display: "flex" }}>
                  <Icon name={it.icon} />
                </span>
                <span className="l">{it.label}</span>
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="me" style={{ borderTop: "1px solid rgba(255,255,255,.09)", padding: "12px 0 16px", display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
        <div
          title={user.name}
          style={{
            width: 40,
            height: 40,
            borderRadius: 3,
            background: "var(--red)",
            color: "var(--white)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "var(--f-display)",
            fontSize: 16,
            letterSpacing: ".04em",
            fontWeight: 700,
          }}
        >
          {user.initials}
        </div>
        {INTERNAL_AREAS.includes(role) &&
          INTERNAL_AREAS.filter((r) => r !== role).map((r) => (
            <Link key={r} href={homeOf(r)} className="navi" style={{ padding: 4 }} title={`Chuyển sang khu ${ROLE_INFO[r].label}`}>
              <Icon name="chevron" />
              <span className="l">{ROLE_INFO[r].label}</span>
            </Link>
          ))}
        {INTERNAL_AREAS.includes(role) && (
          <button type="button" className="navi" style={{ padding: 4 }} title="Đổi mật khẩu" onClick={() => setChangingPassword(true)}>
            <Icon name="key" />
            <span className="l">Mật khẩu</span>
          </button>
        )}
        <button type="button" className="navi" style={{ padding: 4 }} title="Đăng xuất" onClick={() => void logout().finally(() => (qc.clear(), router.push("/login")))}>
          <Icon name="logout" />
          <span className="l">Đăng xuất</span>
        </button>
      </div>
      {changingPassword && <ChangePasswordModal onClose={() => setChangingPassword(false)} />}
    </aside>
  );
}
