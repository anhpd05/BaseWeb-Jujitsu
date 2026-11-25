// identity · tài khoản nội bộ, vai trò và quyền (identity_db). Ghi chỉ SUPER_ADMIN gọi được; đọc cần quyền ADMINS_LIST, ROLES_LIST, PERMISSIONS_LIST.
import { identity } from "@/lib/http";

/** Một quyền của danh mục (GET /admin/permissions); `requires` là id các quyền phải bật kèm. */
export interface IPermission {
  id: number;
  code: string;
  app_service: string;
  module: string;
  method: string;
  path: string;
  name: string;
  requires: number[];
}

/** Một vai trò kèm id quyền đang gán; `is_system` = role hệ thống (không đổi tên, không xóa). */
export interface IRole {
  id: number;
  code: string;
  name: string;
  is_system: boolean;
  admin_count: number;
  permission_ids: number[];
}

/** Một tài khoản nội bộ kèm vai trò đang giữ. */
export interface IAdminAccount {
  id: string;
  email: string;
  full_name: string;
  status: "ACTIVE" | "LOCKED";
  role: { id: number; code: string; name: string };
  created_at: string;
  updated_at: string;
}

// Danh mục quyền admin của mọi service (cần quyền PERMISSIONS_LIST).
export const listPermissions = () => identity.get<IPermission[]>("/admin/permissions");

// Danh sách vai trò (cần quyền ROLES_LIST).
export const listRoles = () => identity.get<IRole[]>("/admin/roles");

// Tạo vai trò tùy biến, ban đầu chưa có quyền; mã trùng (kể cả vai trò đã xóa) thì 409 ROLE_CODE_EXISTS.
export const createRole = (input: { code: string; name: string }) => identity.post<IRole>("/admin/roles", input);

// Đổi tên hiển thị của vai trò tùy biến; vai trò hệ thống thì 403 ROLE_SYSTEM_LOCKED.
export const renameRole = (id: number, name: string) => identity.patch<IRole>(`/admin/roles/${id}`, { name });

// Xóa vai trò tùy biến không còn tài khoản giữ (còn thì 409 ROLE_IN_USE).
export const deleteRole = (id: number) => identity.del(`/admin/roles/${id}`);

// Ghi lại toàn bộ quyền của vai trò; thiếu quyền phụ thuộc thì 400 PERMISSION_DEPENDENCY_MISSING. Có hiệu lực tối đa sau 15 phút (tuổi JWT).
export const saveRolePermissions = (id: number, ids: number[]) => identity.put<IRole>(`/admin/roles/${id}/permissions`, { permission_ids: ids });

// Danh sách tài khoản nội bộ (cần quyền ADMINS_LIST).
export const listAdmins = () => identity.get<IAdminAccount[]>("/admin/admins");

// Tạo tài khoản nội bộ với mật khẩu tạm; không có luồng mời qua email.
export const createAdmin = (input: { email: string; full_name: string; password: string; role_id: number }) => identity.post<IAdminAccount>("/admin/admins", input);

// Đổi vai trò hoặc khóa/mở khóa tài khoản (không xóa tài khoản).
export const updateAdmin = (id: string, changes: { role_id?: number; status?: "ACTIVE" | "LOCKED" }) =>
  identity.patch<IAdminAccount>(`/admin/admins/${encodeURIComponent(id)}`, changes);
