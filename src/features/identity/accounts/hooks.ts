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
