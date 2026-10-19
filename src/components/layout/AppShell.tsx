"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { activeNavKey, pageTitle, ROLE_INFO, type Role } from "@/lib/navigation";
import { Rail } from "./Rail";
import { Topbar } from "./Topbar";

const TOP_NOTE: Partial<Record<Role, { label: string; tone: "pending" | "outline" }>> = {
  headjudge: { label: "Engine MMA · luật Jujitsu chưa chốt", tone: "pending" },
  admin: { label: "CMS legacy · phạm vi chưa chốt", tone: "outline" },
};

/** Sidebar + topbar + scrolling content area for one role. */
export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  const pathname = usePathname();
  const active = activeNavKey(pathname);
  const title = pageTitle(role, pathname);

  return (
    <div className={cn("app", role === "headjudge" && "ops", role === "admin" && "cms")}>
      <Rail role={role} active={active} />
      <div className="main">
        <Topbar crumbs={["ViMMA", ROLE_INFO[role].label, title]} showEvent={role === "btc" || role === "clb" || role === "headjudge"} forClub={role === "clb"} note={TOP_NOTE[role]} />
        <div className="scroll">
          <div className="wrap">{children}</div>
        </div>
      </div>
    </div>
  );
}
