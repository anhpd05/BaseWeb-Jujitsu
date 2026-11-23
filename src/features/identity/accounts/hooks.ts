"use client";

import { useQuery } from "@tanstack/react-query";
import * as api from "@/api/identity/accounts";
import { useApiMutation } from "@/lib/query";

export const useAdmins = () => useQuery({ queryKey: ["identity", "accounts"], queryFn: api.listAdmins });
export const useRoles = () => useQuery({ queryKey: ["identity", "roles"], queryFn: api.listRoles });

export const useAssignRole = () =>
  useApiMutation((v: { username: string; role: string }) => api.assignRole(v.username, v.role), { success: (v) => `Đã gán vai ${v.role} cho ${v.username}.` });
export const useSaveRolePermissions = () =>
  useApiMutation((v: { id: number; name: string; onIds: number[] }) => api.saveRolePermissions(v.id, v.onIds), { success: (v) => `Đã lưu quyền của ${v.name}.` });
export const useCreateRole = () =>
  useApiMutation((name: string) => api.createRole(name), {
    success: () => "Đã tạo vai trò.",
  });
export const useInviteAccount = () =>
  useApiMutation((v: { username: string; full_name: string; email: string; role: string }) => api.inviteAccount(v), {
    success: (v) => `Đã gửi lời mời tới ${v.email}. Tài khoản ${v.username} chờ kích hoạt.`,
  });
export const useSetAccountActive = () =>
  useApiMutation((v: { username: string; active: boolean; invited?: boolean }) => api.setAccountActive(v.username, v.active), {
    success: (v) => (v.invited ? `Đã kích hoạt ${v.username}.` : v.active ? `Đã mở khóa ${v.username}.` : `Đã khóa ${v.username} — tài khoản không đăng nhập được.`),
  });
export const useRenameRole = () => useApiMutation((v: { id: number; name: string }) => api.renameRole(v.id, v.name), { success: () => "Đã đổi tên vai trò." });
export const useDeleteRole = () => useApiMutation((v: { id: number; name: string }) => api.deleteRole(v.id), { success: (v) => `Đã xóa vai trò ${v.name}.` });
