"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/cn";
import { activeNavKey, DAI_HOI_AREAS, findNavItem, firstAllowedScreen, pageTitle, ROLE_INFO, type Role } from "@/lib/navigation";
import { hasPermission } from "@/lib/permissions";
import { PageForbidden } from "./PageStates";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

const TOP_NOTE: Partial<Record<Role, { label: string; tone: "pending" | "outline" }>> = {
  headjudge: { label: "Engine MMA · luật Jujitsu chưa chốt", tone: "pending" },
  admin: { label: "Commerce · identity · nội dung giải", tone: "outline" },
};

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
      <div className={cn("app", DAI_HOI_AREAS.includes(role) && "theme-dai-hoi", role === "headjudge" && "ops", role === "admin" && "cms")}>
        <Sidebar active={active} />
        <div className="main">
          <Topbar crumbs={["ViMMA", ROLE_INFO[role].label, title]} showEvent={role === "btc" || role === "headjudge" || (role === "admin" && !!ADMIN_EVENT_SCREENS[active])} note={TOP_NOTE[role]} />
          <div className="scroll">
            <div className="wrap">
              <PageGate role={role} active={active}>
                {children}
              </PageGate>
            </div>
          </div>
        </div>
      </div>
    </AuthProvider>
  );
}
