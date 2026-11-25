"use client";

import { useQuery } from "@tanstack/react-query";
import * as api from "@/api/identity/accounts";
import { useApiMutation } from "@/lib/query";

/** Tùy chọn của query đọc: `enabled` = false khi tài khoản không có quyền đọc (không gọi API bị từ chối). */
export interface IQueryOptions {
  enabled?: boolean;
}

// Danh sách tài khoản nội bộ (quyền ADMINS_LIST).
export const useAdmins = ({ enabled = true }: IQueryOptions = {}) => useQuery({ queryKey: ["identity", "admins"], queryFn: api.listAdmins, enabled });

// Danh sách vai trò (quyền ROLES_LIST).
export const useRoles = ({ enabled = true }: IQueryOptions = {}) => useQuery({ queryKey: ["identity", "roles"], queryFn: api.listRoles, enabled });

// Danh mục quyền admin (quyền PERMISSIONS_LIST).
export const usePermissions = ({ enabled = true }: IQueryOptions = {}) => useQuery({ queryKey: ["identity", "permissions"], queryFn: api.listPermissions, enabled });

// Tạo tài khoản nội bộ bằng mật khẩu tạm.
export const useCreateAdmin = () =>
  useApiMutation((v: Parameters<typeof api.createAdmin>[0]) => api.createAdmin(v), {
    success: (v) => `Đã tạo tài khoản ${v.email}.`,
  });

// Gán vai trò, khóa hoặc mở khóa tài khoản; câu thông báo theo trường đổi. `roleName` chỉ để ghi vào câu thông báo.
export const useUpdateAdmin = () =>
  useApiMutation((v: { admin: api.IAdminAccount; changes: Parameters<typeof api.updateAdmin>[1]; roleName?: string }) => api.updateAdmin(v.admin.id, v.changes), {
    success: (v) => {
      if (v.changes.status === "LOCKED") return `Đã khóa ${v.admin.full_name}: tài khoản không đăng nhập được.`;
      if (v.changes.status === "ACTIVE") return `Đã mở khóa ${v.admin.full_name}.`;
      return `Đã gán vai trò ${v.roleName ?? ""} cho ${v.admin.full_name}.`;
    },
  });

// Tạo vai trò tùy biến (chưa có quyền nào).
export const useCreateRole = () => useApiMutation((v: { code: string; name: string }) => api.createRole(v), { success: (v) => `Đã tạo vai trò ${v.code}.` });

// Đổi tên hiển thị của vai trò tùy biến.
export const useRenameRole = () => useApiMutation((v: { id: number; name: string }) => api.renameRole(v.id, v.name), { success: () => "Đã đổi tên vai trò." });

// Xóa vai trò tùy biến không còn tài khoản giữ.
export const useDeleteRole = () => useApiMutation((v: { id: number; name: string }) => api.deleteRole(v.id), { success: (v) => `Đã xóa vai trò ${v.name}.` });

// Lưu toàn bộ quyền của một vai trò; `name` chỉ để ghi vào câu thông báo.
export const useSaveRolePermissions = () =>
  useApiMutation((v: { id: number; name: string; ids: number[] }) => api.saveRolePermissions(v.id, v.ids), { success: (v) => `Đã lưu quyền của ${v.name}.` });
