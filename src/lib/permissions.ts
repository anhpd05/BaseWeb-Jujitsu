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
  // Competition — CLB, VĐV, loại hình, giải, hạng mục (BE-Jujitsu/libs/contracts/src/lib/permissions.ts:106-305).
  CLUBS_LIST: "CLUBS_LIST",
  CLUBS_CREATE: "CLUBS_CREATE",
  CLUBS_UPDATE: "CLUBS_UPDATE",
  CLUBS_DELETE: "CLUBS_DELETE",
  ATHLETES_LIST: "ATHLETES_LIST",
  ATHLETES_DETAIL: "ATHLETES_DETAIL",
  ATHLETES_CREATE: "ATHLETES_CREATE",
  ATHLETES_UPDATE: "ATHLETES_UPDATE",
  ATHLETES_DELETE: "ATHLETES_DELETE",
  DISCIPLINES_LIST: "DISCIPLINES_LIST",
  DISCIPLINES_CREATE: "DISCIPLINES_CREATE",
  DISCIPLINES_UPDATE: "DISCIPLINES_UPDATE",
  DISCIPLINES_DELETE: "DISCIPLINES_DELETE",
  EVENTS_LIST: "EVENTS_LIST",
  EVENTS_DETAIL: "EVENTS_DETAIL",
  EVENTS_CREATE: "EVENTS_CREATE",
  EVENTS_UPDATE: "EVENTS_UPDATE",
  EVENTS_DELETE: "EVENTS_DELETE",
  CATEGORIES_LIST: "CATEGORIES_LIST",
  CATEGORIES_CREATE: "CATEGORIES_CREATE",
  CATEGORIES_DETAIL: "CATEGORIES_DETAIL",
  CATEGORIES_UPDATE: "CATEGORIES_UPDATE",
  CATEGORIES_DELETE: "CATEGORIES_DELETE",
  CATEGORIES_LOCK: "CATEGORIES_LOCK",
  CATEGORIES_UNLOCK: "CATEGORIES_UNLOCK",
  ANNOUNCEMENTS_LIST: "ANNOUNCEMENTS_LIST",
  ANNOUNCEMENTS_CREATE: "ANNOUNCEMENTS_CREATE",
  ANNOUNCEMENTS_UPDATE: "ANNOUNCEMENTS_UPDATE",
  ANNOUNCEMENTS_DELETE: "ANNOUNCEMENTS_DELETE",
  ANNOUNCEMENTS_PUSH: "ANNOUNCEMENTS_PUSH",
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
