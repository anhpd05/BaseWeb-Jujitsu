"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { activeNavKey, pageTitle, ROLE_INFO, type Role } from "@/lib/navigation";
import { Rail } from "./Rail";
import { RequireSession } from "./RequireSession";
import { Topbar } from "./Topbar";

const TOP_NOTE: Partial<Record<Role, { label: string; tone: "pending" | "outline" }>> = {
  headjudge: { label: "Engine MMA · luật Jujitsu chưa chốt", tone: "pending" },
  admin: { label: "Commerce · identity · nội dung giải", tone: "outline" },
};

/** Admin screens scoped to the tournament being worked on (topbar shows the event picker). */
const ADMIN_EVENT_SCREENS: Record<string, true> = { ann: true };

/** Sidebar + topbar + scrolling content area for one role. */
export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  const pathname = usePathname();
  const active = activeNavKey(pathname);
  const title = pageTitle(role, pathname);

  return (
    <RequireSession area={role}>
      <div className={cn("app", role === "headjudge" && "ops", role === "admin" && "cms")}>
        <Rail role={role} active={active} />
        <div className="main">
          <Topbar role={role} crumbs={["ViMMA", ROLE_INFO[role].label, title]} showEvent={role === "btc" || role === "headjudge" || (role === "admin" && !!ADMIN_EVENT_SCREENS[active])} note={TOP_NOTE[role]} />
          <div className="scroll">
            <div className="wrap">{children}</div>
          </div>
        </div>
      </div>
    </RequireSession>
  );
}
