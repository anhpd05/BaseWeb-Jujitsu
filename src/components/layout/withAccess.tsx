"use client";

import type { ComponentType } from "react";
import { Access } from "./Access";
import type { PermCode } from "@/lib/permissions";

// HOC: bọc một màn bằng <Access perm> để khai quyền ngay chỗ export; không đủ quyền thì vẽ màn 403 thay cho màn.
export function withAccess<P extends object>(Screen: ComponentType<P>, perm: PermCode): ComponentType<P> {
  function WithAccess(props: P) {
    return (
      <Access perm={perm}>
        <Screen {...props} />
      </Access>
    );
  }
  WithAccess.displayName = `withAccess(${Screen.displayName ?? Screen.name ?? "Screen"})`;
  return WithAccess;
}
