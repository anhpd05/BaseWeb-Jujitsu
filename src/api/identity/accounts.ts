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
  email: string | null;
  /** Invited, not activated yet (cannot sign in until activated). */
  invited: boolean;
  /** "YYYY-MM-DDTHH:mm" of the last sign-in, null if never. */
  lastLogin: string | null;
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
  /** Built-in role the app refers to by name (SUPER_ADMIN, ADMIN…): cannot be renamed or deleted. */
  system?: boolean;
};

export const listAdmins = () => identity.get<Account[]>("/accounts");

export const assignRole = (username: string, role: string) => identity.put(`/accounts/${encodeURIComponent(username)}/role`, { role });

export const listRoles = () => identity.get<RoleDTO[]>("/roles");

/** Ids of the permissions that are on. Refused (403) for the root role. Takes effect within 15 minutes (JWT lifetime). */
export const saveRolePermissions = (id: number, onIds: number[]) => identity.put(`/roles/${id}/permissions`, { onIds });

/** A new role starts with no permission. */
export const createRole = (name: string) => identity.post("/roles", { name });

/** Custom roles only. Accounts holding the role follow the new name. */
export const renameRole = (id: number, name: string) => identity.patch(`/roles/${id}`, { name });

/** Custom roles with no account only. */
export const deleteRole = (id: number) => identity.del(`/roles/${id}`);

/** Invites an internal account: it cannot sign in until activated (mock: initial password vijj2026). */
export const inviteAccount = (input: { username: string; full_name: string; email: string; role: string }) => identity.post("/accounts", input);

/** Locks / unlocks an account; activating an invited account completes the invitation. Locked accounts cannot sign in. */
export const setAccountActive = (username: string, active: boolean) => identity.patch(`/accounts/${encodeURIComponent(username)}`, { active });
