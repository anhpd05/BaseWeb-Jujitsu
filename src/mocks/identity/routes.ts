import type { IAdminPermissionView, IAdminProfileResponse, IAccessTokenResponse } from "@/types/identity.auth";
import type { IAdminAccount, IRole } from "@/api/identity/accounts";
import { PERMS, type PermCode } from "@/lib/permissions";
import { HttpError, MockResponse, route, type Caller, type Route } from "../http";
import { getIdentityStore, persistIdentityStore, type IMockAdmin, type IMockRole } from "./store";
import { missionRoutes } from "./missions";
import { ACCESS_TTL_MS, REFRESH_TTL_MS, signAccessToken } from "./tokens";

// identity giả sau gateway, theo hợp đồng admin của BE: đăng nhập trả access token trong body; refresh token nằm trong
// "cookie" giả (sessionStorage, chỉ mock đọc), đóng vai cookie HttpOnly vijj_admin_rt mà JS của trang không đọc được.
// `caller.username` của mock chứa id admin (ad_...), giống claim `sub` của JWT thật.

type Refresh = {
  adminId: string;
  chain: string;
  used: boolean;
  expiresAt: number;
};
// identity is a server: its refresh-token table must outlive a browser reload, so the mock keeps it in sessionStorage.
const KEY = "vijj.mock.identity.tokens";
const saved = (() => {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null") as { tokens: [string, Refresh][]; revoked: string[] } | null;
  } catch {
    return null;
  }
})();
const refreshTokens = new Map<string, Refresh>(saved?.tokens ?? []);
const revokedChains = new Set<string>(saved?.revoked ?? []);
const persist = () => {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ tokens: [...refreshTokens], revoked: [...revokedChains] }));
  } catch {
    // storage blocked: the table lives in memory only
  }
};

// Khóa sessionStorage thay cho cookie HttpOnly vijj_admin_rt của identity thật.
const REFRESH_COOKIE_KEY = "vijj.mock.cookie.vijj_admin_rt";

// Đọc refresh token trong cookie giả; null khi chưa đăng nhập hoặc storage bị chặn.
function readRefreshCookie(): string | null {
  try {
    return sessionStorage.getItem(REFRESH_COOKIE_KEY);
  } catch {
    return null;
  }
}

// Ghi refresh token vào cookie giả; null thì xóa (đăng xuất, token hỏng).
function writeRefreshCookie(refreshToken: string | null) {
  try {
    if (refreshToken) sessionStorage.setItem(REFRESH_COOKIE_KEY, refreshToken);
    else sessionStorage.removeItem(REFRESH_COOKIE_KEY);
  } catch {
    // storage bị chặn: không lưu được phiên giả
  }
}

const rnd = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);

const SUPER_ADMIN_CODE = "SUPER_ADMIN";
// Id số từ client chặn ở 1…2147483647 như BE (cột SERIAL là integer).
const PG_INT_MAX = 2_147_483_647;
const ROLE_CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,31}$/;
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_NAME_LENGTH = 100;

// Tài khoản theo id; không có thì 404 ADMIN_NOT_FOUND.
function admin(id: string): IMockAdmin {
  const found = getIdentityStore().admins.find((x) => x.id === id);
  if (!found) throw new HttpError("Không tìm thấy tài khoản.", 404, "ADMIN_NOT_FOUND");
  return found;
}

// Vai trò chưa xóa theo id; undefined khi không có hoặc đã xóa.
function findRole(id: number): IMockRole | undefined {
  return getIdentityStore().roles.find((x) => x.id === id && !x.deleted);
}

// Vai trò hiện tại của tài khoản (mọi tài khoản trong store đều trỏ tới vai trò còn sống vì xóa vai trò kiểm admin_count).
function roleOf(a: IMockAdmin): IMockRole {
  const found = findRole(a.roleId);
  if (!found) throw new HttpError("Không tìm thấy vai trò.", 404, "ROLE_NOT_FOUND");
  return found;
}

// Cấp access token và refresh token mới (ghi vào cookie giả). Làm mới thì giữ chuỗi và hạn tuyệt đối của phiên, như BE.
function issue(adminId: string, chain = rnd(), expiresAt = Date.now() + REFRESH_TTL_MS): IAccessTokenResponse {
  const a = admin(adminId);
  const newRefreshToken = rnd();
  refreshTokens.set(newRefreshToken, { adminId, chain, used: false, expiresAt });
  persist();
  writeRefreshCookie(newRefreshToken);
  return {
    access_token: signAccessToken(adminId, [roleOf(a).code]),
    token_type: "Bearer",
    expires_in: ACCESS_TTL_MS / 1000,
  };
}

// Đăng nhập admin bằng email. Sai email, sai mật khẩu hay tài khoản khóa đều trả cùng một 401 INVALID_CREDENTIALS như
// identity thật, để không lộ lý do.
// Đăng ký fan giả: kiểm email trùng với tài khoản đã có (409 như BE), không lưu thêm.
function registerFan(body: { email?: string; password?: string; full_name?: string }) {
  const email = String(body?.email ?? "").trim().toLowerCase();
  if (!email || String(body?.password ?? "").length < 8 || !String(body?.full_name ?? "").trim()) {
    throw new HttpError("Dữ liệu đăng ký không hợp lệ.", 400, "VALIDATION_ERROR");
  }
  if (getIdentityStore().admins.some((a) => a.email.toLowerCase() === email)) throw new HttpError("Email đã được dùng.", 409, "EMAIL_EXISTS");
  return { id: `fan_${Date.now()}`, email };
}

function login(email: string, password: string) {
  const s = getIdentityStore();
  const normalizedEmail = String(email ?? "").trim().toLowerCase();
  const a = s.admins.find((x) => x.email.toLowerCase() === normalizedEmail);
  if (!a || s.passwords[a.id] !== password || a.status !== "ACTIVE") {
    throw new HttpError("Sai email hoặc mật khẩu.", 401, "INVALID_CREDENTIALS");
  }
  return issue(a.id);
}

// Bản ghi của refresh token đang nằm trong cookie giả; undefined khi chưa đăng nhập hoặc token lạ.
function currentRefresh(): Refresh | undefined {
  const refreshToken = readRefreshCookie();
  return refreshToken ? refreshTokens.get(refreshToken) : undefined;
}

// Thu hồi cả chuỗi của refresh token (nếu có) rồi xóa cookie giả.
function revokeRefresh(r: Refresh | undefined) {
  if (r) revokedChains.add(r.chain);
  persist();
  writeRefreshCookie(null);
}

// Làm mới bằng refresh token trong cookie giả: mỗi token dùng một lần (dùng lại thì thu hồi cả chuỗi); hết hạn, bị thu
// hồi, hoặc tài khoản đã bị khóa thì trả 401 INVALID_REFRESH_TOKEN.
function refresh() {
  const r = currentRefresh();
  const owner = r ? getIdentityStore().admins.find((x) => x.id === r.adminId) : undefined;
  if (!r || r.used || r.expiresAt < Date.now() || revokedChains.has(r.chain) || owner?.status !== "ACTIVE") {
    revokeRefresh(r);
    throw new HttpError("Phiên đăng nhập đã hết hạn.", 401, "INVALID_REFRESH_TOKEN");
  }
  r.used = true;
  return issue(r.adminId, r.chain, r.expiresAt);
}

// Đăng xuất: thu hồi chuỗi refresh token của cookie giả rồi xóa cookie.
function logout() {
  revokeRefresh(currentRefresh());
}

// Quyền của vai trò dưới dạng hồ sơ /admin/me; SUPER_ADMIN trả rỗng (qua mọi kiểm quyền, không cần gán).
function permissionViews(r: IMockRole): IAdminPermissionView[] {
  if (r.code === SUPER_ADMIN_CODE) return [];
  return getIdentityStore()
    .permissions.filter((p) => r.permission_ids.includes(p.id))
    .map(({ id, code, app_service, module, method, path, name }) => ({ id, code, app_service, module, method, path, name }));
}

// Hồ sơ admin đúng dạng GET /admin/me của identity: `role` là mã vai trò, `permissions` là quyền hiện tại của vai trò.
function adminProfile(adminId: string): IAdminProfileResponse {
  const a = admin(adminId);
  const r = roleOf(a);
  return { id: a.id, email: a.email, full_name: a.full_name, status: a.status, role: r.code, permissions: permissionViews(r) };
}

function changePassword(adminId: string, current: string, next: string) {
  const s = getIdentityStore();
  if (!current || s.passwords[adminId] !== current) throw new HttpError("Mật khẩu hiện tại không đúng.", 400, "WRONG_CURRENT_PASSWORD");
  if (next.length < MIN_PASSWORD_LENGTH) throw new HttpError("Mật khẩu mới tối thiểu 8 ký tự.");
  if (next === current) throw new HttpError("Mật khẩu mới phải khác mật khẩu hiện tại.", 400, "SAME_PASSWORD");
  s.passwords[adminId] = next;
  persistIdentityStore();
}

// ── Phân quyền (mock không giữ quyền trong token như JWT thật: kiểm theo quyền hiện tại của vai trò, Q20) ──

// Người gọi phải là tài khoản có thật; token của tài khoản đã mất thì 401.
function callerAdmin(caller: Caller): IMockAdmin {
  const found = caller ? getIdentityStore().admins.find((x) => x.id === caller.username) : undefined;
  if (!found) throw new HttpError("Phiên đăng nhập không hợp lệ hoặc đã hết hạn.", 401, "UNAUTHORIZED");
  return found;
}

const PERMISSION_DENIED_MESSAGE = "Tài khoản không có quyền thực hiện thao tác này.";

// Route đọc: vai trò của người gọi phải có quyền `code` (SUPER_ADMIN luôn qua), không thì 403 PERMISSION_DENIED.
function requirePermission(caller: Caller, code: PermCode) {
  const r = roleOf(callerAdmin(caller));
  if (r.code === SUPER_ADMIN_CODE) return;
  const permission = getIdentityStore().permissions.find((p) => p.code === code);
  if (!permission || !r.permission_ids.includes(permission.id)) throw new HttpError(PERMISSION_DENIED_MESSAGE, 403, "PERMISSION_DENIED");
}

// Route ghi: chỉ SUPER_ADMIN, không thì 403 PERMISSION_DENIED. Trả tài khoản người gọi.
function requireSuperAdmin(caller: Caller): IMockAdmin {
  const me = callerAdmin(caller);
  if (roleOf(me).code !== SUPER_ADMIN_CODE) throw new HttpError(PERMISSION_DENIED_MESSAGE, 403, "PERMISSION_DENIED");
  return me;
}

// ── Vai trò ──

// Id số của tham số đường dẫn hoặc body: số nguyên 1…PG_INT_MAX, không thì 400.
function intId(value: unknown, message: string): number {
  const n = typeof value === "string" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > PG_INT_MAX) throw new HttpError(message);
  return n;
}

// Vai trò đúng dạng GET /admin/roles trả về.
function roleView(r: IMockRole): IRole {
  const admins = getIdentityStore().admins;
  return {
    id: r.id,
    code: r.code,
    name: r.name,
    is_system: r.is_system,
    admin_count: admins.filter((a) => a.roleId === r.id).length,
    permission_ids: [...r.permission_ids].sort((a, b) => a - b),
  };
}

// Tên hiển thị của vai trò: chuỗi 1–100 ký tự sau khi cắt khoảng trắng, không thì 400.
function cleanName(value: unknown, label: string): string {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name || name.length > MAX_NAME_LENGTH) throw new HttpError(`${label} 1–${MAX_NAME_LENGTH} ký tự.`);
  return name;
}

// Tạo vai trò tùy biến, chưa có quyền. Mã trùng (kể cả vai trò đã xóa) thì 409 ROLE_CODE_EXISTS.
function createRole(body: { code?: unknown; name?: unknown } | undefined) {
  const code = typeof body?.code === "string" ? body.code : "";
  if (!ROLE_CODE_PATTERN.test(code)) throw new HttpError("Mã vai trò 2–32 ký tự: chữ HOA, số, gạch dưới, bắt đầu bằng chữ.");
  const name = cleanName(body?.name, "Tên vai trò");
  const s = getIdentityStore();
  if (s.roles.some((r) => r.code === code)) throw new HttpError("Mã vai trò đã tồn tại.", 409, "ROLE_CODE_EXISTS");
  const created: IMockRole = { id: Math.max(0, ...s.roles.map((r) => r.id)) + 1, code, name, is_system: false, permission_ids: [], deleted: false };
  s.roles.push(created);
  persistIdentityStore();
  return new MockResponse(201, roleView(created));
}

// Đổi tên hiển thị; vai trò hệ thống thì 403 ROLE_SYSTEM_LOCKED.
function renameRole(id: number, body: { name?: unknown } | undefined) {
  const r = findRole(id);
  if (!r) throw new HttpError("Không tìm thấy vai trò.", 404, "ROLE_NOT_FOUND");
  if (r.is_system) throw new HttpError("Vai trò hệ thống không đổi tên được.", 403, "ROLE_SYSTEM_LOCKED");
  r.name = cleanName(body?.name, "Tên vai trò");
  persistIdentityStore();
  return roleView(r);
}

// Xóa mềm vai trò tùy biến: hệ thống thì 403 ROLE_SYSTEM_LOCKED, còn tài khoản giữ thì 409 ROLE_IN_USE.
function deleteRole(id: number) {
  const r = findRole(id);
  if (!r) throw new HttpError("Không tìm thấy vai trò.", 404, "ROLE_NOT_FOUND");
  if (r.is_system) throw new HttpError("Vai trò hệ thống không xóa được.", 403, "ROLE_SYSTEM_LOCKED");
  if (getIdentityStore().admins.some((a) => a.roleId === r.id)) throw new HttpError("Còn tài khoản giữ vai trò này.", 409, "ROLE_IN_USE");
  r.deleted = true;
  persistIdentityStore();
}

// Ghi lại toàn bộ quyền của vai trò: SUPER_ADMIN khóa sửa, id lạ thì 400 PERMISSION_NOT_FOUND, thiếu quyền phụ thuộc thì
// 400 PERMISSION_DEPENDENCY_MISSING kèm danh sách `missing`.
function saveRolePermissions(id: number, body: { permission_ids?: unknown } | undefined) {
  const r = findRole(id);
  if (!r) throw new HttpError("Không tìm thấy vai trò.", 404, "ROLE_NOT_FOUND");
  if (r.code === SUPER_ADMIN_CODE) throw new HttpError("Vai trò quản trị cao nhất không sửa quyền.", 403, "ROLE_SYSTEM_LOCKED");
  const raw = body?.permission_ids;
  if (!Array.isArray(raw)) throw new HttpError("permission_ids phải là mảng id quyền.");
  const ids = [...new Set(raw.map((x) => intId(x, "permission_ids chỉ nhận số nguyên dương.")))];
  const catalog = getIdentityStore().permissions;
  if (ids.some((x) => !catalog.some((p) => p.id === x))) throw new HttpError("Có quyền không còn trong danh mục.", 400, "PERMISSION_NOT_FOUND");
  const chosen = new Set(ids);
  const missing = catalog
    .filter((p) => chosen.has(p.id) && p.requires.some((need) => !chosen.has(need)))
    .map((p) => ({
      code: p.code,
      requires: p.requires.filter((need) => !chosen.has(need)).map((need) => catalog.find((q) => q.id === need)!.code),
    }));
  if (missing.length > 0) throw new HttpError("Thiếu quyền phụ thuộc.", 400, "PERMISSION_DEPENDENCY_MISSING", { statusCode: 400, error: "Bad Request", missing });
  r.permission_ids = ids.sort((a, b) => a - b);
  persistIdentityStore();
  return roleView(r);
}

// ── Tài khoản nội bộ ──

// Tài khoản đúng dạng GET /admin/admins trả về.
function adminView(a: IMockAdmin): IAdminAccount {
  const r = roleOf(a);
  return { id: a.id, email: a.email, full_name: a.full_name, status: a.status, role: { id: r.id, code: r.code, name: r.name }, created_at: a.created_at, updated_at: a.updated_at };
}

// Vai trò để gán cho tài khoản: không có (hoặc đã xóa) thì 400 ROLE_NOT_FOUND; SUPER_ADMIN thì 403 SUPER_ADMIN_NOT_ASSIGNABLE.
function assignableRole(roleId: unknown): IMockRole {
  const r = findRole(intId(roleId, "role_id phải là số nguyên dương."));
  if (!r) throw new HttpError("Không tìm thấy vai trò.", 400, "ROLE_NOT_FOUND");
  if (r.code === SUPER_ADMIN_CODE) throw new HttpError("Không gán vai trò quản trị cao nhất cho tài khoản khác.", 403, "SUPER_ADMIN_NOT_ASSIGNABLE");
  return r;
}

// Tạo tài khoản nội bộ bằng mật khẩu tạm; email trùng thì 409 EMAIL_EXISTS.
function createAdmin(body: { email?: unknown; full_name?: unknown; password?: unknown; role_id?: unknown } | undefined) {
  const email = typeof body?.email === "string" ? body.email.trim() : "";
  if (!EMAIL_PATTERN.test(email)) throw new HttpError("Email không hợp lệ.");
  const fullName = cleanName(body?.full_name, "Họ tên");
  const password = typeof body?.password === "string" ? body.password : "";
  if (password.length < MIN_PASSWORD_LENGTH) throw new HttpError("Mật khẩu tối thiểu 8 ký tự.");
  const s = getIdentityStore();
  if (s.admins.some((a) => a.email.toLowerCase() === email.toLowerCase())) throw new HttpError("Email đã được dùng.", 409, "EMAIL_EXISTS");
  const r = assignableRole(body?.role_id);
  const now = new Date().toISOString();
  const created: IMockAdmin = { id: `ad_${rnd()}`, email, full_name: fullName, status: "ACTIVE", roleId: r.id, created_at: now, updated_at: now };
  s.admins.push(created);
  s.passwords[created.id] = password;
  persistIdentityStore();
  return new MockResponse(201, adminView(created));
}

// Đổi vai trò hoặc trạng thái (ACTIVE/LOCKED): không tự sửa mình (CANNOT_MODIFY_SELF), không sửa SUPER_ADMIN
// (SUPER_ADMIN_LOCKED), body không có gì để đổi thì 400 EMPTY_UPDATE.
function updateAdmin(me: IMockAdmin, id: string, body: { role_id?: unknown; status?: unknown } | undefined) {
  const hasRole = body?.role_id !== undefined;
  const hasStatus = body?.status !== undefined;
  if (!hasRole && !hasStatus) throw new HttpError("Chưa có gì thay đổi.", 400, "EMPTY_UPDATE");
  if (hasStatus && body?.status !== "ACTIVE" && body?.status !== "LOCKED") throw new HttpError("status chỉ nhận ACTIVE hoặc LOCKED.");
  const target = admin(id);
  if (target.id === me.id) throw new HttpError("Không tự đổi vai trò hay khóa tài khoản đang đăng nhập.", 403, "CANNOT_MODIFY_SELF");
  if (roleOf(target).code === SUPER_ADMIN_CODE) throw new HttpError("Không sửa tài khoản quản trị cao nhất.", 403, "SUPER_ADMIN_LOCKED");
  if (hasRole) target.roleId = assignableRole(body?.role_id).id;
  if (hasStatus) target.status = body?.status as IMockAdmin["status"];
  target.updated_at = new Date().toISOString();
  persistIdentityStore();
  return adminView(target);
}

// Bảng route của identity giả: auth admin (login, refresh, logout, me), đổi mật khẩu, quyền, vai trò, tài khoản nội bộ.
export const identityRoutes: Route[] = [
  route("POST /admin/auth/login", ({ body }) => login(body?.email, body?.password), { public: true }),
  route("POST /auth/register", ({ body }) => registerFan(body), { public: true }),
  route("POST /admin/auth/refresh", () => refresh(), { public: true }),
  route("POST /admin/auth/logout", () => logout()),
  route("GET /admin/me", ({ caller }) => adminProfile(callerAdmin(caller).id)),
  route("POST /admin/auth/change-password", ({ caller, body }) => changePassword(callerAdmin(caller).id, body.current, body.next)),
  route("GET /admin/permissions", ({ caller }) => (requirePermission(caller, PERMS.PERMISSIONS_LIST), getIdentityStore().permissions)),
  route("GET /admin/roles", ({ caller }) => (requirePermission(caller, PERMS.ROLES_LIST), getIdentityStore().roles.filter((r) => !r.deleted).map(roleView))),
  route("POST /admin/roles", ({ caller, body }) => (requireSuperAdmin(caller), createRole(body))),
  route("PATCH /admin/roles/:id", ({ caller, params, body }) => (requireSuperAdmin(caller), renameRole(intId(params.id, "id vai trò không hợp lệ."), body))),
  route("DELETE /admin/roles/:id", ({ caller, params }) => (requireSuperAdmin(caller), deleteRole(intId(params.id, "id vai trò không hợp lệ.")))),
  route("PUT /admin/roles/:id/permissions", ({ caller, params, body }) => (requireSuperAdmin(caller), saveRolePermissions(intId(params.id, "id vai trò không hợp lệ."), body))),
  route("GET /admin/admins", ({ caller }) => (requirePermission(caller, PERMS.ADMINS_LIST), getIdentityStore().admins.map(adminView))),
  route("POST /admin/admins", ({ caller, body }) => (requireSuperAdmin(caller), createAdmin(body))),
  route("PATCH /admin/admins/:id", ({ caller, params, body }) => updateAdmin(requireSuperAdmin(caller), params.id, body)),
  ...missionRoutes,
];
