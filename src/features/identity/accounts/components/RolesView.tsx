"use client";

import { useState } from "react";
import { Badge, Button, Card, ConfirmDialog, Icon, IconButton, Modal, PageHeader, SignatureBand } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useAdmins, useCreateRole, useDeleteRole, useRenameRole, useRoles, useSaveRolePermissions } from "../hooks";
import { AssignRoleModal } from "./AssignRoleModal";
import { SchemaFormModal } from "@/components/patterns";

/** Hệ thống · Vai trò & quyền: permission matrix by module (each permission is one endpoint). */
export function RolesView() {
  const { data: roles = [] } = useRoles();
  const save = useSaveRolePermissions();
  const create = useCreateRole();
  const [selected, setSelected] = useState(2);
  const [draft, setDraft] = useState<Record<number, Set<number>>>({});
  const [creating, setCreating] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [assign, setAssign] = useState<string | null>(null);
  const { data: accounts = [] } = useAdmins();
  const rename = useRenameRole();
  const del = useDeleteRole();
  const role = roles.find((r) => r.id === selected) ?? roles[0];
  if (!role) return null;
  const locked = !!role.root;
  const on = draft[role.id] ?? new Set(role.perms.flatMap((g) => g.items.filter((i) => i.on).map((i) => i.id)));
  const dirty = !!draft[role.id];
  const membersOf = (name: string) => accounts.filter((a) => a.role === name);
  const members = membersOf(role.name);
  const permCount = role.perms.reduce((n, g) => n + g.items.length, 0);
  const toggle = (id: number) => {
    if (locked) return;
    const n = new Set(on);
    if (!n.delete(id)) n.add(id);
    setDraft({ ...draft, [role.id]: n });
  };

  return (
    <>
      <PageHeader
        eyebrow="CMS · Hệ thống"
        title="Vai trò & quyền"
        subtitle="Ma trận quyền theo service sở hữu (identity, competition, scoring, commerce) — mỗi quyền là một endpoint (method)."
        actions={
          <>
            <Button variant="ghost" icon="plus" onClick={() => setCreating(true)}>
              Tạo vai trò
            </Button>
            <Button
              variant="primary"
              disabled={!dirty}
              loading={save.isPending}
              onClick={() =>
                save.mutate(
                  { id: role.id, name: role.name, onIds: [...on] },
                  {
                    onSuccess: () =>
                      setDraft((d) => {
                        const { [role.id]: _, ...rest } = d;
                        return rest;
                      }),
                  },
                )
              }
            >
              Lưu quyền
            </Button>
          </>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Vai trò", roles.length, "ink"],
          ["Quyền (endpoint)", permCount, "ink"],
          ["Tài khoản", accounts.length, "ink"],
          ["Vai trò tự tạo", roles.filter((r) => !r.system).length, "gold"],
        ]}
      />
      <div className="split" style={{ gridTemplateColumns: "220px minmax(0,1fr)" }}>
        <Card>
          <div className="card-b stack" style={{ gap: 4 }}>
            {roles.map((r) => (
              <button key={r.id} type="button" className={cn("rl-item", r.id === role.id && "on")} onClick={() => setSelected(r.id)}>
                <b>{r.name}</b>
                <span className="tag">{r.root ? "root" : `${membersOf(r.name).length} TK`}</span>
              </button>
            ))}
          </div>
        </Card>
        <div className="stack">
          <div className="row sb">
            <div className="h2" style={{ fontSize: 26 }}>
              {role.name}
            </div>
            {locked && (
              <Badge tone="ink">
                <Icon name="lockSm" />
                Vai root — khóa sửa
              </Badge>
            )}
            {dirty && <Badge tone="pending">Có thay đổi chưa lưu</Badge>}
            <div className="row" style={{ gap: 6, marginLeft: "auto" }}>
              <Button size="sm" icon="users" onClick={() => setShowMembers(true)}>
                {`Thành viên (${members.length})`}
              </Button>
              {!role.system && (
                <>
                  <IconButton icon="edit" label="Đổi tên vai trò" onClick={() => setRenaming(true)} />
                  <IconButton icon="trash" label={members.length ? "Còn tài khoản giữ vai trò — không xóa được" : "Xóa vai trò"} tone="red" disabled={members.length > 0} onClick={() => setDeleting(true)} />
                </>
              )}
            </div>
          </div>
          {role.perms.map((g) => (
            <Card key={g.mod}>
              <div className="card-h">
                <span className="h3">{g.mod}</span>
                <span className="tag">{`${g.items.filter((i) => on.has(i.id)).length}/${g.items.length}`}</span>
              </div>
              <div className="card-b perm-grid">
                {g.items.map((i) => (
                  <button key={i.id} type="button" className={cn("perm", on.has(i.id) && "on")} onClick={() => toggle(i.id)}>
                    <span className="mth">{i.method}</span>
                    <span className="mono">{i.name}</span>
                    <span className="pid">#{i.id}</span>
                  </button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      </div>
      {showMembers && (
        <Modal open size="md" eyebrow="Thành viên vai trò" title={role.name} note={`${members.length} tài khoản`} actions={<Button variant="ghost" onClick={() => setShowMembers(false)}>Đóng</Button>} onClose={() => setShowMembers(false)}>
          {members.length === 0 && <div className="empty">Chưa có tài khoản nào giữ vai trò này.</div>}
          {members.map((a) => (
            <div key={a.username} className="row sb" style={{ padding: "8px 0", borderTop: "1px solid var(--line)" }}>
              <span>
                <b>{a.full_name}</b>
                <span className="mono" style={{ marginLeft: 8 }}>
                  {a.username}
                </span>
              </span>
              {!role.root && (
                <Button size="sm" icon="edit" onClick={() => setAssign(a.username)}>
                  Đổi vai trò
                </Button>
              )}
            </div>
          ))}
        </Modal>
      )}
      {assign && accounts.find((a) => a.username === assign) && (
        <AssignRoleModal admin={accounts.find((a) => a.username === assign)!} roles={roles.filter((r) => !r.root).map((r) => r.name)} onClose={() => setAssign(null)} />
      )}
      {renaming && (
        <SchemaFormModal
          eyebrow="CMS · Vai trò"
          title={`Đổi tên ${role.name}`}
          note="Tài khoản đang giữ vai trò này tự đổi theo tên mới."
          fields={[{ key: "name", label: "Tên vai trò", required: true, value: role.name, hint: "CHỮ_HOA, số, gạch dưới" }]}
          loading={rename.isPending}
          onClose={() => setRenaming(false)}
          onSubmit={(v) => rename.mutate({ id: role.id, name: String(v.name) }, { onSuccess: () => setRenaming(false) })}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Xóa vai trò ${role.name}`}
          eyebrow="Thao tác không hoàn tác"
          body={["Vai trò và cấu hình quyền của nó bị xóa. Không có tài khoản nào đang giữ vai trò này."]}
          confirmLabel="Xóa vai trò"
          danger
          loading={del.isPending}
          onConfirm={() => del.mutate({ id: role.id, name: role.name }, { onSuccess: () => (setDeleting(false), setSelected(roles[0]?.id ?? 1)) })}
          onClose={() => setDeleting(false)}
        />
      )}
      {creating && (
        <SchemaFormModal
          eyebrow="CMS · Vai trò"
          title="Tạo vai trò"
          note="Vai trò mới chưa có quyền nào — bật quyền rồi bấm Lưu quyền."
          fields={[{ key: "name", label: "Tên vai trò", required: true, hint: "CHỮ_HOA, số, gạch dưới" }]}
          loading={create.isPending}
          onClose={() => setCreating(false)}
          onSubmit={(v) =>
            create.mutate(v.name as string, {
              onSuccess: () => setCreating(false),
            })
          }
        />
      )}
    </>
  );
}
