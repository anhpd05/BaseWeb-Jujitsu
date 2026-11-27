import type { IPermission } from "@/api/identity/accounts";

/** Một nhóm quyền theo service sở hữu, bên trong chia theo module. */
export interface IPermissionGroup {
  appService: string;
  modules: { module: string; items: IPermission[] }[];
}

// Bật quyền `id` cùng mọi quyền nó cần (danh mục BE đã liệt kê đủ quyền phụ thuộc bắc cầu); trả tập mới, không sửa tập cũ.
export function enablePermission(selected: ReadonlySet<number>, id: number, catalog: IPermission[]): Set<number> {
  const next = new Set(selected);
  next.add(id);
  for (const need of catalog.find((p) => p.id === id)?.requires ?? []) next.add(need);
  return next;
}

// Tắt quyền `id` rồi lặp tắt mọi quyền đang chọn có `requires` chứa một quyền vừa bị tắt, tới khi không còn gì để tắt.
export function disablePermission(selected: ReadonlySet<number>, id: number, catalog: IPermission[]): Set<number> {
  const next = new Set(selected);
  const removed = [id];
  next.delete(id);
  while (removed.length > 0) {
    const gone = removed.pop()!;
    for (const permission of catalog) {
      if (next.has(permission.id) && permission.requires.includes(gone)) {
        next.delete(permission.id);
        removed.push(permission.id);
      }
    }
  }
  return next;
}

// Quyền nào cần quyền `id` (để màn hiện chú thích "tắt quyền này sẽ tắt cả ...").
export function dependentsOf(id: number, catalog: IPermission[]): IPermission[] {
  return catalog.filter((p) => p.requires.includes(id));
}

// Bật (`on`) hoặc tắt cùng lúc các quyền `ids` (cả module hoặc cả danh mục), vẫn kéo theo quyền phụ thuộc như khi bật/tắt
// từng quyền; trả tập mới, không sửa tập cũ.
export function setPermissions(selected: ReadonlySet<number>, ids: number[], on: boolean, catalog: IPermission[]): Set<number> {
  let next = new Set(selected);
  for (const id of ids) next = on ? enablePermission(next, id, catalog) : disablePermission(next, id, catalog);
  return next;
}

/** Mức bật của một nhóm quyền: tất cả, một phần, hay không quyền nào (nhóm rỗng tính là "none"). */
export type GroupState = "all" | "some" | "none";

// Đếm quyền trong `ids` đang bật để vẽ Switch của module hoặc của cả vai trò.
export function groupState(selected: ReadonlySet<number>, ids: number[]): GroupState {
  const count = ids.filter((id) => selected.has(id)).length;
  return count === 0 ? "none" : count === ids.length ? "all" : "some";
}

// Nhóm danh mục theo app_service rồi module, giữ thứ tự BE trả.
export function groupPermissions(catalog: IPermission[]): IPermissionGroup[] {
  const groups: IPermissionGroup[] = [];
  for (const permission of catalog) {
    let group = groups.find((g) => g.appService === permission.app_service);
    if (!group) groups.push((group = { appService: permission.app_service, modules: [] }));
    let mod = group.modules.find((m) => m.module === permission.module);
    if (!mod) group.modules.push((mod = { module: permission.module, items: [] }));
    mod.items.push(permission);
  }
  return groups;
}

// Nhãn tiếng Việt của nhóm (service) và module quyền; key lạ (BE thêm sau) hiện nguyên key để không mất thông tin.
const SERVICE_LABEL: Record<string, string> = { identity: "Tài khoản", competition: "Thi đấu" };
const MODULE_LABEL: Record<string, string> = {
  admins: "Tài khoản quản trị",
  permissions: "Danh mục quyền",
  roles: "Vai trò",
  users: "Người dùng (fan)",
  athletes: "Vận động viên",
  categories: "Hạng cân & nội dung",
  clubs: "Câu lạc bộ",
  disciplines: "Môn thi",
  events: "Giải đấu",
};

export const serviceLabel = (service: string): string => SERVICE_LABEL[service] ?? service;
export const moduleLabel = (module: string): string => MODULE_LABEL[module] ?? module;
