"use client";

import type { ReactNode } from "react";
import { useCan, useIsSuperAdmin } from "@/context/AuthContext";
import type { PermCode } from "@/lib/permissions";
import { PageForbidden } from "./PageStates";

/** Điều kiện của <Access>: cần quyền `perm`, hoặc chỉ SUPER_ADMIN (`superOnly`). */
type AccessRule =
  { perm: PermCode; superOnly?: never } | { superOnly: true; perm?: never };

/** Props của <Access>: `hide` = không đủ quyền thì không vẽ gì (nút); mặc định vẽ màn 403 (khối nội dung). */
export type AccessProps = AccessRule & { hide?: boolean; children: ReactNode | ((allowed: boolean) => ReactNode) };

// Vẽ children khi tài khoản đủ quyền; không đủ thì ẩn (hide) hoặc hiện màn 403. Chỉ để giao diện gọn: API vẫn kiểm quyền.
export function Access({
  perm,
  superOnly,
  hide = false,
  children,
}: AccessProps) {
  const can = useCan(perm); // check xem tài khoản có quyền `perm` không / (SUPER_ADMIN luôn có)
  const isSuper = useIsSuperAdmin(); // check xem tài khoản có phải SUPER_ADMIN không
  const allowed = superOnly ? isSuper : can;
  // Render props: children là hàm thì tự quyết cách vẽ theo `allowed` (vd. nút xám thay vì ẩn).
  if (typeof children === "function") return <>{children(allowed)}</>;
  if (allowed) return <>{children}</>;
  return hide ? null : <PageForbidden />;
}
