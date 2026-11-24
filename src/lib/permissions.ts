import type { ISessionUser } from "@/types/identity.auth";

// Code quyền admin, chép từ danh mục BE (BE-Jujitsu/libs/contracts/src/lib/permissions.ts, khóa của ALL_PERMISSIONS).
// BE thêm quyền thì chép thêm dòng ở đây; gõ sai tên thì TypeScript báo lỗi ở nơi dùng.
export const PERMS = {
  USERS_LIST: "USERS_LIST",
  USERS_DETAIL: "USERS_DETAIL",
  USERS_CREATE: "USERS_CREATE",
  USERS_UPDATE: "USERS_UPDATE",
  USERS_DELETE: "USERS_DELETE",
  USERS_RESTORE: "USERS_RESTORE",
  PERMISSIONS_LIST: "PERMISSIONS_LIST",
  ROLES_LIST: "ROLES_LIST",
  ADMINS_LIST: "ADMINS_LIST",
} as const;

/** Tên một quyền admin. */
export type PermCode = keyof typeof PERMS;

/** Role qua mọi kiểm quyền (BE bỏ perms khỏi token và trả permissions: [] cho role này). */
export const SUPER_ADMIN_ROLE = "SUPER_ADMIN";

// Tài khoản có được dùng chức năng cần quyền `code` không: không cần quyền → có; chưa có phiên → không; SUPER_ADMIN → có.
export function hasPermission(
  user: ISessionUser | null | undefined,
  code: PermCode | undefined,
): boolean {
  if (code === undefined) return true;
  if (!user) return false;
  if (user.roles.includes(SUPER_ADMIN_ROLE)) return true;
  return user.permissions.includes(code); // hàm kiểm tra xem code có trong danh sách permissions của user hay không
}

// Tài khoản có phải SUPER_ADMIN không; nút ghi role, tài khoản admin chỉ hiện cho role này (route BE chỉ SUPER_ADMIN gọi được).
export function isSuperAdmin(user: ISessionUser | null | undefined): boolean {
  return !!user && user.roles.includes(SUPER_ADMIN_ROLE);
}
