import type { IPermission } from "@/api/identity/accounts";

// Data owned by identity (identity_db): internal accounts, roles, the permission catalog.
// VĐV, CLB and HLV have no account (BTC enters their data); fans are identity users too but never use this web app.

/** Vai trò trong store giả; `deleted` = đã xóa mềm (mã vẫn bị giữ, như BE). */
export interface IMockRole {
  id: number;
  code: string;
  name: string;
  is_system: boolean;
  permission_ids: number[];
  deleted: boolean;
}

/** Tài khoản nội bộ trong store giả; vai trò giữ bằng id. */
export interface IMockAdmin {
  id: string;
  email: string;
  full_name: string;
  status: "ACTIVE" | "LOCKED";
  roleId: number;
  created_at: string;
  updated_at: string;
}

/** Toàn bộ dữ liệu identity giả; `passwords` theo id admin (mật khẩu demo, không phải mật khẩu thật). */
export interface IIdentityStore {
  permissions: IPermission[];
  roles: IMockRole[];
  admins: IMockAdmin[];
  passwords: Record<string, string>;
}

// Khóa sessionStorage của store; đổi cấu trúc thì tăng phiên bản, khóa cũ bị bỏ qua.
const STORE_KEY = "vijj.mock.identity.store.v2";

let store: IIdentityStore | null = null;

// Danh mục quyền giống BE (BE-Jujitsu/libs/contracts/src/lib/permissions.ts), id 1–9; sắp theo app_service, module, id
// như GET /admin/permissions. `requires` là id của quyền phải bật kèm.
function buildPermissions(): IPermission[] {
  const def = (id: number, code: string, module: string, method: string, path: string, name: string, requires: number[] = []): IPermission => ({
    id,
    code,
    app_service: "identity",
    module,
    method,
    path,
    name,
    requires,
  });
  return [
    def(9, "ADMINS_LIST", "admins", "GET", "/admin/admins", "Xem tài khoản quản trị"),
    def(7, "PERMISSIONS_LIST", "permissions", "GET", "/admin/permissions", "Xem danh mục quyền"),
    def(8, "ROLES_LIST", "roles", "GET", "/admin/roles", "Xem vai trò", [7]),
    def(1, "USERS_LIST", "users", "GET", "/admin/users", "Xem danh sách fan"),
    def(2, "USERS_DETAIL", "users", "GET", "/admin/users/:id", "Xem chi tiết fan", [1]),
    def(3, "USERS_CREATE", "users", "POST", "/admin/users", "Tạo tài khoản fan", [1]),
    def(4, "USERS_UPDATE", "users", "PATCH", "/admin/users/:id", "Sửa tài khoản fan", [1, 2]),
    def(5, "USERS_DELETE", "users", "DELETE", "/admin/users/:id", "Xóa tài khoản fan", [1]),
    def(6, "USERS_RESTORE", "users", "POST", "/admin/users/:id/restore", "Khôi phục tài khoản fan", [1]),
  ];
}

// Dữ liệu gốc: 3 vai trò hệ thống của BE (SUPER_ADMIN, ADMIN, STAFF) cộng HEAD_REFEREE cho khu headjudge, 5 tài khoản demo.
function buildInitialStore(): IIdentityStore {
  const permissions = buildPermissions();
  const roles: IMockRole[] = [
    { id: 1, code: "SUPER_ADMIN", name: "Quản trị cao nhất", is_system: true, permission_ids: [], deleted: false },
    { id: 2, code: "ADMIN", name: "Quản trị", is_system: true, permission_ids: permissions.map((p) => p.id).sort((a, b) => a - b), deleted: false },
    { id: 3, code: "STAFF", name: "Nhân viên", is_system: true, permission_ids: [1], deleted: false },
    { id: 4, code: "HEAD_REFEREE", name: "Trọng tài chính", is_system: true, permission_ids: [], deleted: false },
  ];
  // Email giữ dạng <tên>@vimma.vn (khớp DEMO_ACCOUNT của navigation.ts); mọi mật khẩu demo là "vijj2026".
  const admins: IMockAdmin[] = (
    [
      ["root", "Quản trị gốc", 1, "2024-12-01"],
      ["btc.admin", "Ban tổ chức", 2, "2025-02-11"],
      ["can.do", "Nhân viên cân đo", 3, "2025-06-03"],
      ["soat.ve", "Nhân viên soát vé", 3, "2025-07-19"],
      ["trongtai.chinh", "Trọng tài chính", 4, "2026-01-05"],
    ] as const
  ).map(([name, full_name, roleId, created]) => ({
    id: `ad_${name}`,
    email: `${name}@vimma.vn`,
    full_name,
    status: "ACTIVE" as const,
    roleId,
    created_at: `${created}T08:00:00.000Z`,
    updated_at: `${created}T08:00:00.000Z`,
  }));
  const passwords = Object.fromEntries(admins.map((a) => [a.id, "vijj2026"]));
  return { permissions, roles, admins, passwords };
}

// Đọc store đã lưu trong tab; null khi chưa có, hỏng hoặc storage bị chặn.
function readSavedStore(): IIdentityStore | null {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    return raw ? (JSON.parse(raw) as IIdentityStore) : null;
  } catch {
    return null;
  }
}

// Store của identity giả: lấy từ sessionStorage nếu tab đã có (gõ URL, F5 không làm mất role và tài khoản vừa tạo), không
// thì dựng dữ liệu gốc.
export function getIdentityStore(): IIdentityStore {
  store ??= readSavedStore() ?? buildInitialStore();
  return store;
}

// Ghi store vào sessionStorage; gọi sau mỗi thao tác ghi. Storage bị chặn thì store chỉ sống trong bộ nhớ.
export function persistIdentityStore() {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(getIdentityStore()));
  } catch {
    // storage bị chặn: dữ liệu giả chỉ nằm trong bộ nhớ
  }
}
