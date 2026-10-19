"use client";

import { useState } from "react";
import { Badge, Button, Card, Icon, PageHeader } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useCreateRole, useRoles, useSaveRolePermissions } from "../hooks";
import { CmsFormModal } from "./CmsFormModal";

/** Hệ thống · Vai trò & quyền: permission matrix by module (each permission is one endpoint). */
export function RolesView() {
  const { data: roles = [] } = useRoles();
  const save = useSaveRolePermissions();
  const create = useCreateRole();
  const [selected, setSelected] = useState(2);
  const [draft, setDraft] = useState<Record<number, Set<number>>>({});
  const [creating, setCreating] = useState(false);
  const role = roles.find((r) => r.id === selected) ?? roles[0];
  if (!role) return null;
  const locked = !!role.root || !!role.viewOnly;
  const on = draft[role.id] ?? new Set(role.perms.flatMap((g) => g.items.filter((i) => i.on).map((i) => i.id)));
  const dirty = !!draft[role.id];
  const toggle = (id: number) => {
    if (locked) return;
    const n = new Set(on);
    if (!n.delete(id)) n.add(id);
    setDraft({ ...draft, [role.id]: n });
  };

  return (
    <>
      <PageHeader
        tag="VAI TRÒ"
        eyebrow="Hệ thống · Vai trò"
        title="Vai trò & quyền"
        subtitle="Ma trận quyền theo module — mỗi quyền là một endpoint (method)."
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
      <div className="legacy-band">
        <b className="lg">LEGACY</b>Màn CMS — phạm vi kế thừa chưa chốt (file 08).
      </div>
      <div className="split" style={{ gridTemplateColumns: "220px minmax(0,1fr)" }}>
        <Card>
          <div className="card-b stack" style={{ gap: 4 }}>
            {roles.map((r) => (
              <button key={r.id} type="button" className={cn("rl-item", r.id === role.id && "on")} onClick={() => setSelected(r.id)}>
                <b>{r.name}</b>
                {(r.root || r.viewOnly) && <span className="tag">{r.root ? "root" : "view-only"}</span>}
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
                {role.root ? "Vai root — khóa sửa" : "Vai chỉ xem — khóa sửa"}
              </Badge>
            )}
            {dirty && <Badge tone="pending">Có thay đổi chưa lưu</Badge>}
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
      {creating && (
        <CmsFormModal
          title="Tạo vai trò"
          fields={[{ key: "name", label: "Tên vai trò", required: true }]}
          loading={create.isPending}
          onClose={() => setCreating(false)}
          onSubmit={(v) => create.mutate(v.name as string, { onSuccess: () => setCreating(false) })}
        />
      )}
    </>
  );
}
