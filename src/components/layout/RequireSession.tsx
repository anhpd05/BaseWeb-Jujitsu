"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useSession } from "@/api/gateway";
import { Button, Card, EmptyState } from "@/components/ui";
import { AREA_ROLES, type Role } from "@/lib/navigation";

/**
 * Area guard: an internal area needs a session from identity whose role is allowed there. The gateway enforces the
 * same rule on every call (JWT + permission); this only avoids rendering a page whose requests would all be refused.
 */
export function RequireSession({ area, children }: { area: Role; children: ReactNode }) {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const allowed = AREA_ROLES[area];

  useEffect(() => {
    if (allowed && session === null) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [allowed, session, pathname, router]);

  if (!allowed) return <>{children}</>;
  if (!session) return null;
  if (!session.user.roles.some((r) => allowed.includes(r)))
    return (
      <div className="wrap" style={{ paddingTop: 80 }}>
        <Card>
          <EmptyState title="Tài khoản không có quyền vào khu này">
            {session.user.fullName} ({session.user.roles.join(", ")}) không được dùng khu này.{" "}
            <Button variant="ghost" size="sm" onClick={() => router.push("/login")}>
              Đăng nhập tài khoản khác
            </Button>
          </EmptyState>
        </Card>
      </div>
    );
  return <>{children}</>;
}
