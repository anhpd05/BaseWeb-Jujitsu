"use client";

import type { ReactNode } from "react";
import { useCan, useIsSuperAdmin } from "@/context/AuthContext";
import type { PermCode } from "@/lib/permissions";
import { PageForbidden } from "./PageStates";

/** Điều kiện của <Access>: cần quyền `perm`, hoặc chỉ SUPER_ADMIN (`superOnly`). */
type AccessRule = { perm: PermCode; superOnly?: never } | { superOnly: true; perm?: never };

/** Props của <Access>: `hide` = không đủ quyền thì không vẽ gì (nút); mặc định vẽ màn 403 (khối nội dung). */
export type AccessProps = AccessRule & { hide?: boolean; children: ReactNode };

// Vẽ children khi tài khoản đủ quyền; không đủ thì ẩn (hide) hoặc hiện màn 403. Chỉ để giao diện gọn: API vẫn kiểm quyền.
export function Access({ perm, superOnly, hide = false, children }: AccessProps) {
  const can = useCan(perm);
  const isSuper = useIsSuperAdmin();
  const allowed = superOnly ? isSuper : can;
  if (allowed) return <>{children}</>;
  return hide ? null : <PageForbidden />;
}
