// identity · tài khoản nội bộ, vai trò và quyền (identity_db). Quyền nhóm theo service sở hữu; mỗi quyền là một endpoint.
import { identity } from "@/api/gateway";

/** An internal account (BTC, staff, head referee, super admin). */
export type Account = {
  username: string;
  full_name: string;
  role: string;
  desc: string;
  active: boolean;
  created: string;
};
export type Permission = {
  id: number;
  name: string;
  method: string;
  on: boolean;
};
/** A role with its permission matrix, grouped by owning service (`mod` = identity / competition / scoring / commerce). */
export type RoleDTO = {
  id: number;
  name: string;
  perms: { mod: string; items: Permission[] }[];
  root?: boolean;
};

export const listAdmins = () => identity.get<Account[]>("/accounts");

export const assignRole = (username: string, role: string) => identity.put(`/accounts/${encodeURIComponent(username)}/role`, { role });

export const listRoles = () => identity.get<RoleDTO[]>("/roles");

/** Ids of the permissions that are on. Refused (403) for the root role. Takes effect within 15 minutes (JWT lifetime). */
export const saveRolePermissions = (id: number, onIds: number[]) => identity.put(`/roles/${id}/permissions`, { onIds });

/** A new role starts with no permission. */
export const createRole = (name: string) => identity.post("/roles", { name });
