"use client";

import { useState } from "react";
import { Access } from "@/components/layout/Access";
import { SchemaFormModal } from "@/components/patterns";
import { Alert, Badge, Button, Card, ConfirmDialog, EmptyState, ErrorState, Icon, IconButton, LoadingState, Modal, PageHeader, Progress, SignatureBand, Switch, Table, Tr, type Stat } from "@/components/ui";
import { useCan, useIsSuperAdmin } from "@/context/AuthContext";
import { cn } from "@/lib/cn";
import { SUPER_ADMIN_ROLE } from "@/lib/permissions";
import { useToast } from "@/store/toast";
import type { IAdminAccount } from "@/api/identity/accounts";
import { useAdmins, useCreateRole, useDeleteRole, usePermissions, useRenameRole, useRoles, useSaveRolePermissions } from "../hooks";
import { dependentsOf, disablePermission, enablePermission, groupPermissions, groupState, moduleLabel, serviceLabel, setPermissions } from "../model";
import { AssignRoleModal } from "./AssignRoleModal";

// Hai tập id quyền có giống nhau không (không phân biệt thứ tự).
const sameSet = (a: ReadonlySet<number>, b: ReadonlySet<number>) => a.size === b.size && [...a].every((x) => b.has(x));

/** Hệ thống · Vai trò & quyền: bảng phân quyền chia module (cột trái, có Switch bật cả module) và quyền của module đang chọn
 *  (cột phải, ô tích từng quyền); SUPER_ADMIN tạo, đổi tên, xóa vai trò và bật/tắt quyền (quyền phụ thuộc tự bật/tắt theo). */
export function RolesView() {
  const isSuperAdmin = useIsSuperAdmin();
  const canListAdmins = useCan("ADMINS_LIST");
  const rolesQuery = useRoles();
  const roles = rolesQuery.data ?? [];
  const permsQuery = usePermissions({ enabled: useCan("PERMISSIONS_LIST") });
  const catalog = permsQuery.data ?? [];
  const adminsQuery = useAdmins({ enabled: canListAdmins });
  const accounts = adminsQuery.data ?? [];
  const save = useSaveRolePermissions();
  const create = useCreateRole();
  const rename = useRenameRole();
  const del = useDeleteRole();
  const toast = useToast();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [moduleKey, setModuleKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<number, Set<number>>>({});
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [assign, setAssign] = useState<IAdminAccount | null>(null);

  const header = (
    <PageHeader
      eyebrow="Hệ thống · Phân quyền"
      title="Vai trò & quyền"
      subtitle="Chọn vai trò, rồi bật quyền theo nhóm. Bật một quyền thì quyền nó cần tự bật; tắt thì quyền cần nó tự tắt."
      actions={
        <Access superOnly hide>
          <Button size="lg" icon="plus" onClick={() => setCreating(true)}>
            Tạo vai trò
          </Button>
        </Access>
      }
    />
  );
  const createRoleModal = (
    <SchemaFormModal
      eyebrow="Vai trò & quyền"
      title="Tạo vai trò"
      note="Vai trò mới chưa có quyền nào — bật quyền rồi bấm Lưu quyền."
      fields={[
        { key: "code", label: "Mã vai trò", required: true, hint: "CHỮ_HOA, số, gạch dưới; 2–32 ký tự, bắt đầu bằng chữ" },
        { key: "name", label: "Tên vai trò", required: true },
      ]}
      loading={create.isPending}
      onClose={() => setCreating(false)}
      onSubmit={(v) =>
        create.mutate(
          { code: String(v.code).trim().toUpperCase(), name: String(v.name).trim() },
          {
            onSuccess: (created) => {
              setCreating(false);
              setSelectedId(created.id);
            },
          },
        )
      }
    />
  );
  const role = roles.find((r) => r.id === selectedId) ?? roles.find((r) => r.code !== SUPER_ADMIN_ROLE) ?? roles[0];
  if (!role) {
    return (
      <>
        {header}
        {rolesQuery.isError ? (
          <ErrorState what="danh sách vai trò" onRetry={() => rolesQuery.refetch()} />
        ) : (
          <Card>{rolesQuery.isPending ? <LoadingState /> : <EmptyState title="Chưa có vai trò" />}</Card>
        )}
        {creating && createRoleModal}
      </>
    );
  }
  const isRootRole = role.code === SUPER_ADMIN_ROLE;
  const readOnly = !isSuperAdmin || isRootRole;
  const saved = new Set(isRootRole ? catalog.map((p) => p.id) : role.permission_ids);
  const on = draft[role.id] ?? saved;
  const dirty = !!draft[role.id];
  const members = canListAdmins ? accounts.filter((a) => a.role.id === role.id) : [];
  const nameOf = (id: number) => catalog.find((p) => p.id === id)?.name ?? `#${id}`;
  const groups = groupPermissions(catalog).map((g) => ({
    service: g.appService,
    modules: g.modules.map((m) => ({ ...m, service: g.appService, key: `${g.appService}/${m.module}`, ids: m.items.map((i) => i.id) })),
  }));
  const modules = groups.flatMap((g) => g.modules);
  const current = modules.find((m) => m.key === moduleKey) ?? modules[0];
  const allIds = catalog.map((p) => p.id);
  const allState = groupState(on, allIds);
  const onCount = allIds.filter((id) => on.has(id)).length;
  const changed = (id: number) => on.has(id) !== saved.has(id);
  const changeCount = allIds.filter(changed).length;

  const discard = () =>
    setDraft((d) => {
      const { [role.id]: _, ...rest } = d;
      return rest;
    });
  // Ghi bản nháp; `targets` là quyền người dùng bấm. Quyền khác đổi theo luật phụ thuộc thì báo bằng toast cho khỏi bất ngờ.
  // Bản nháp trùng bản đã lưu thì bỏ nháp.
  const apply = (next: Set<number>, targets: number[]) => {
    if (readOnly) return;
    const extra = catalog.filter((p) => !targets.includes(p.id) && on.has(p.id) !== next.has(p.id));
    if (extra.length > 0) toast(`${next.has(extra[0].id) ? "Bật kèm" : "Tắt kèm"} quyền liên quan: ${extra.map((p) => p.name).join(", ")}`);
    setDraft((d) => {
      const { [role.id]: _, ...rest } = d;
      return sameSet(next, saved) ? rest : { ...rest, [role.id]: next };
    });
  };
  const toggle = (id: number) => apply(on.has(id) ? disablePermission(on, id, catalog) : enablePermission(on, id, catalog), [id]);
  // Switch của module hoặc của cả vai trò: đang bật đủ thì tắt hết; bật một phần hoặc chưa bật thì bật đủ.
  const toggleGroup = (ids: number[]) => apply(setPermissions(on, ids, groupState(on, ids) !== "all", catalog), ids);

  const stats: Stat[] = [
    ["Vai trò", roles.length, "ink"],
    ["Quyền", permsQuery.data ? catalog.length : "—", "blue"],
    ...(canListAdmins ? ([["Tài khoản", adminsQuery.data ? accounts.length : "—", "ink"]] as Stat[]) : []),
    ["Vai trò tự tạo", roles.filter((r) => !r.is_system).length, "gold"],
  ];

  return (
    <>
      {header}
      <SignatureBand kind="stats" stats={stats} />
      <div className="rb-layout">
        <Card>
          <nav className="rb-roles" aria-label="Vai trò">
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                className={cn("rl-item", r.id === role.id && "on")}
                aria-current={r.id === role.id ? "true" : undefined}
                onClick={() => setSelectedId(r.id)}
              >
                <b>{r.name}</b>
                <small>{r.code === SUPER_ADMIN_ROLE ? "Toàn quyền" : `${r.admin_count} tài khoản`}</small>
              </button>
            ))}
          </nav>
        </Card>
        <div className="stack">
          <div className="as-role-h">
            <h2 className="h2">
              {role.name}
              <span className="mono">{role.code}</span>
            </h2>
            {isRootRole && (
              <Badge tone="ink">
                <Icon name="lockSm" />
                Toàn quyền, không sửa được
              </Badge>
            )}
            <div className="as-role-acts">
              {canListAdmins && (
                <Button size="sm" icon="users" onClick={() => setShowMembers(true)}>
                  {adminsQuery.data ? `Thành viên (${members.length})` : "Thành viên"}
                </Button>
              )}
              {!role.is_system && (
                <Access superOnly hide>
                  <IconButton icon="edit" label="Đổi tên vai trò" onClick={() => setRenaming(true)} />
                  <IconButton
                    icon="trash"
                    label={role.admin_count > 0 ? "Còn tài khoản giữ vai trò — không xóa được" : "Xóa vai trò"}
                    tone="red"
                    disabled={role.admin_count > 0}
                    onClick={() => setDeleting(true)}
                  />
                </Access>
              )}
            </div>
          </div>
          {isRootRole && <Alert tone="info">Quản trị cao nhất có mọi quyền, không cần gán.</Alert>}
          {!isRootRole && !isSuperAdmin && <Alert tone="info">Bạn chỉ xem được: chỉ Quản trị cao nhất sửa vai trò và quyền.</Alert>}
          {!current &&
            (permsQuery.isError ? (
              <ErrorState what="danh mục quyền" onRetry={() => permsQuery.refetch()} />
            ) : permsQuery.isLoading ? (
              <Card>
                <LoadingState />
              </Card>
            ) : (
              <Alert tone="warn">Chưa xem được danh mục quyền: tài khoản của bạn thiếu quyền “Xem danh mục quyền”.</Alert>
            ))}
          {current && (
            <section className="rb" aria-label={`Bảng phân quyền của ${role.name}`}>
              <div className="rb-top">
                <div className="t">
                  <span className="lbl">Quyền đang bật</span>
                  <span className="n">
                    {onCount}
                    <small>{`/${allIds.length}`}</small>
                  </span>
                  <Progress value={(onCount / allIds.length) * 100} />
                </div>
                <Switch
                  on={allState === "all"}
                  mixed={allState === "some"}
                  label={allState === "all" ? "Đã bật tất cả quyền" : "Bật tất cả quyền"}
                  disabled={readOnly}
                  onToggle={() => toggleGroup(allIds)}
                />
                {!readOnly && (
                  <div className="as-role-save">
                    {dirty && <Badge tone="pending">{`${changeCount} thay đổi chưa lưu`}</Badge>}
                    <Button size="sm" variant="ghost" disabled={!dirty || save.isPending} onClick={discard}>
                      Hoàn tác
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      icon="check"
                      disabled={!dirty}
                      loading={save.isPending}
                      onClick={() => save.mutate({ id: role.id, name: role.name, ids: [...on].sort((a, b) => a - b) }, { onSuccess: discard })}
                    >
                      Lưu quyền
                    </Button>
                  </div>
                )}
              </div>
              <div className="rb-body">
                <div className="rb-mods">
                  {groups.map((g) => (
                    <div key={g.service} role="group" aria-label={serviceLabel(g.service)}>
                      <div className="rb-svc">{serviceLabel(g.service)}</div>
                      {g.modules.map((m) => {
                        const state = groupState(on, m.ids);
                        const active = m.key === current.key;
                        return (
                          <div key={m.key} className={cn("rb-mod", active && "on")}>
                            <button type="button" className="pk" aria-current={active ? "true" : undefined} onClick={() => setModuleKey(m.key)}>
                              {m.module}
                              <span className="ct">{`${m.ids.filter((id) => on.has(id)).length}/${m.ids.length}`}</span>
                              {m.ids.some(changed) && <span className="rb-chg" role="img" aria-label="Có thay đổi chưa lưu" />}
                            </button>
                            <Switch
                              on={state === "all"}
                              mixed={state === "some"}
                              label=""
                              aria-label={`Bật cả nhóm ${moduleLabel(m.module)}`}
                              disabled={readOnly}
                              onToggle={() => toggleGroup(m.ids)}
                            />
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
                <div className="rb-perms">
                  <div className="rb-perms-h">
                    <div>
                      <div className="lbl">{serviceLabel(current.service)}</div>
                      <h3 className="h3">{moduleLabel(current.module)}</h3>
                    </div>
                    <span className="tag">{`${current.ids.filter((id) => on.has(id)).length}/${current.ids.length} quyền`}</span>
                  </div>
                  <Table minWidth={540}>
                    <thead>
                      <tr>
                        <th className="c as-ck">
                          Bật
                        </th>
                        <th>Quyền</th>
                        <th>Đường dẫn</th>
                        <th>Cần quyền</th>
                      </tr>
                    </thead>
                    <tbody>
                      {current.items.map((i) => {
                        const isOn = on.has(i.id);
                        const dependents = dependentsOf(i.id, catalog).filter((d) => on.has(d.id));
                        return (
                          <Tr
                            key={i.id}
                            hover
                            className={cn(!readOnly && "clk", isOn && "is-on", changed(i.id) && "is-changed")}
                            title={isOn && dependents.length > 0 ? `Tắt quyền này sẽ tắt cả: ${dependents.map((d) => d.name).join(", ")}` : undefined}
                            onClick={readOnly ? undefined : () => toggle(i.id)}
                          >
                            <td className="c">
                              {/* Chặn click nổi lên hàng: hàng cũng bật/tắt, để nguyên thì một lần bấm đổi hai lần. */}
                              <label className="rb-ck" onClick={(e) => e.stopPropagation()}>
                                <input type="checkbox" checked={isOn} disabled={readOnly} aria-label={i.name} onChange={() => toggle(i.id)} />
                              </label>
                            </td>
                            <td>
                              <div className="rb-pn">{i.name}</div>
                            </td>
                            <td>
                              <span className="rb-route">
                                <span className="rb-mth">{i.method}</span>
                                <span className="p">{i.path}</span>
                              </span>
                            </td>
                            <td>
                              {i.requires.length > 0 ? (
                                <div className="rb-req">
                                  {i.requires.map((id) => (
                                    <span key={id} className="rb-dep">
                                      {nameOf(id)}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="rb-cd">—</span>
                              )}
                            </td>
                          </Tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>
              </div>
            </section>
          )}
        </div>
      </div>
      {showMembers && (
        <Modal
          open
          size="md"
          eyebrow={role.name}
          title="Thành viên"
          note={`${members.length} tài khoản`}
          actions={
            <Button variant="ghost" onClick={() => setShowMembers(false)}>
              Đóng
            </Button>
          }
          onClose={() => setShowMembers(false)}
        >
          {members.length === 0 && <EmptyState title="Chưa có thành viên">Chưa có tài khoản nào giữ vai trò này.</EmptyState>}
          {members.map((a) => (
            <div key={a.id} className="as-member">
              <div>
                <b>{a.full_name}</b>
                <small className="mono">{a.email}</small>
              </div>
              {!isRootRole && (
                <Access superOnly hide>
                  <Button size="sm" icon="edit" onClick={() => setAssign(a)}>
                    Đổi vai trò
                  </Button>
                </Access>
              )}
            </div>
          ))}
        </Modal>
      )}
      {assign && <AssignRoleModal admin={assign} roles={roles} onClose={() => setAssign(null)} />}
      {renaming && (
        <SchemaFormModal
          eyebrow={`${role.name} · ${role.code}`}
          title="Đổi tên vai trò"
          note="Chỉ đổi tên hiển thị; mã vai trò giữ nguyên."
          fields={[{ key: "name", label: "Tên vai trò", required: true, value: role.name }]}
          loading={rename.isPending}
          onClose={() => setRenaming(false)}
          onSubmit={(v) => rename.mutate({ id: role.id, name: String(v.name).trim() }, { onSuccess: () => setRenaming(false) })}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Xóa vai trò"
          eyebrow={`${role.name} · ${role.code}`}
          body={["Vai trò và cấu hình quyền của nó bị xóa; mã vai trò vẫn bị giữ nên không tạo lại cùng mã được. Không có tài khoản nào đang giữ vai trò này."]}
          confirmLabel="Xóa vai trò"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate({ id: role.id, name: role.name }, { onSuccess: () => (setDeleting(false), setSelectedId(null)) })}
          onClose={() => setDeleting(false)}
        />
      )}
      {creating && createRoleModal}
    </>
  );
}
