"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";
import { activeNavKey, findNavItem, firstAllowedScreen, pageTitle, ROLE_INFO, type Role } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";
import { PageForbidden } from "./PageStates";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

/** Admin screens scoped to the tournament being worked on (topbar shows the event picker). */
const ADMIN_EVENT_SCREENS: Record<string, true> = { ann: true };

// Nội dung của màn đang mở, hoặc màn 403 nếu mục menu của màn cần quyền mà tài khoản không có; nằm trong AuthProvider.
function PageGate({ role, active, children }: { role: Role; active: string; children: ReactNode }) {
  const { user } = useAuth();
  const navItem = findNavItem(role, active)?.item;
  if (navItem && !hasPermission(user, navItem.perm)) return <PageForbidden homeHref={firstAllowedScreen(role, user)} />;
  return <>{children}</>;
}

// Khung của một khu nội bộ (layout.tsx của khu gọi <AppLayout role="btc">): AuthProvider bọc một lần, bên trong là
// Sidebar, Topbar và vùng nội dung cuộn. Sidebar, Topbar và các màn đọc khu + tài khoản qua useAuth().
export function AppLayout({ role, children }: { role: Role; children: ReactNode }) {
  const pathname = usePathname();
  const active = activeNavKey(pathname);
  const title = pageTitle(role, pathname);

  return (
    <AuthProvider area={role}>
      <div className={cn("app theme-dai-hoi", role === "headjudge" && "ops", role === "admin" && "cms")}>
        <a className="skip-link" href="#noi-dung">
          Bỏ qua menu, tới nội dung
        </a>
        <Sidebar active={active} />
        <div className="main">
          <Topbar crumbs={["VIMMA", ROLE_INFO[role].label, title]} showEvent={role === "btc" || role === "headjudge" || (role === "admin" && !!ADMIN_EVENT_SCREENS[active])} />
          <div className="scroll">
            <main className="wrap" id="noi-dung" tabIndex={-1}>
              <PageGate role={role} active={active}>
                {children}
              </PageGate>
            </main>
          </div>
        </div>
      </div>
    </AuthProvider>
  );
}
