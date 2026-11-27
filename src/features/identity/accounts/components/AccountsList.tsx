"use client";

import { useState } from "react";
import { SchemaFormModal } from "@/components/patterns";
import { Access } from "@/components/layout/Access";
import { Badge, Button, ConfirmDialog, EmptyState, IconButton, PageHeader, SearchInput, SignatureBand, Table, Tabs, type BadgeTone } from "@/components/ui";
import { useAuth, useIsSuperAdmin } from "@/context/AuthContext";
import { formatDate } from "@/lib/format";
import { SUPER_ADMIN_ROLE } from "@/lib/permissions";
import type { IAdminAccount } from "@/api/identity/accounts";
import { useAdmins, useCreateAdmin, useRoles, useUpdateAdmin } from "../hooks";
import { AssignRoleModal } from "./AssignRoleModal";

type Tab = IAdminAccount["status"] | "all";

const STATUS: Record<IAdminAccount["status"], { label: string; tone: BadgeTone }> = {
  ACTIVE: { label: "Hoạt động", tone: "ok" },
  LOCKED: { label: "Đã khóa", tone: "red" },
};

/** Hệ thống · Tài khoản nội bộ: ai có quyền ADMINS_LIST thì xem; SUPER_ADMIN tạo tài khoản, gán vai trò, khóa / mở khóa. */
export function AccountsList() {
  const { user } = useAuth();
  const isSuperAdmin = useIsSuperAdmin();
  const { data: all = [] } = useAdmins();
  // Người chỉ có quyền ADMINS_LIST không gọi /admin/roles (cần quyền ROLES_LIST); danh sách vai trò chỉ để SUPER_ADMIN gán.
  const { data: roles = [] } = useRoles({ enabled: isSuperAdmin });
  const create = useCreateAdmin();
  const update = useUpdateAdmin();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [assign, setAssign] = useState<IAdminAccount | null>(null);
  const [creating, setCreating] = useState(false);
  const [locking, setLocking] = useState<IAdminAccount | null>(null);

  const key = q.trim().toLowerCase();
  const matched = all.filter((a) => !key || `${a.full_name} ${a.email}`.toLowerCase().includes(key));
  const rows = matched.filter((a) => tab === "all" || a.status === tab);
  const count = (t: Tab) => matched.filter((a) => t === "all" || a.status === t).length;
  const assignable = roles.filter((r) => r.code !== SUPER_ADMIN_ROLE);

  return (
    <>
      <PageHeader
        eyebrow="CMS · Hệ thống"
        title="Tài khoản nội bộ"
        subtitle="Tài khoản nội bộ (BTC, nhân viên, trọng tài chính). Quyền cấp theo vai trò, không theo từng người. Tài khoản bị khóa không đăng nhập được."
        actions={
          <Access superOnly hide>
            <Button variant="primary" icon="plus" onClick={() => setCreating(true)}>
              Tạo tài khoản
            </Button>
          </Access>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Tài khoản", all.length, "ink"],
          ["Vai trò đang dùng", new Set(all.map((a) => a.role.code)).size, "ink"],
          ["Hoạt động", all.filter((a) => a.status === "ACTIVE").length, "ink"],
          ["Đã khóa", all.filter((a) => a.status === "LOCKED").length, "red"],
        ]}
      />
      <div className="toolbar">
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          items={[
            { value: "all", label: "Tất cả", count: count("all") },
            { value: "ACTIVE", label: "Đang hoạt động", count: count("ACTIVE") },
            { value: "LOCKED", label: "Đã khóa", count: count("LOCKED") },
          ]}
        />
        <div style={{ width: 280 }}>
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Họ tên, email" />
        </div>
      </div>
      <section className="panel">
        <div className="panel-h">
          <b className="h2">Tài khoản</b>
          <span className="badge">{rows.length} tài khoản</span>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="Không có tài khoản">Đổi từ khóa hoặc tab.</EmptyState>
        ) : (
          <Table minWidth={800}>
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>Vai trò</th>
                <th>Trạng thái</th>
                <th>Ngày tạo</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const isMe = a.id === user?.id;
                const protectedAcc = isMe || a.role.code === SUPER_ADMIN_ROLE;
                return (
                  <tr key={a.id} className="hov">
                    <td>
                      <div className="who">
                        <div className="n">
                          {a.full_name}
                          {isMe && <span style={{ color: "var(--redTx)", fontSize: 11.5, fontWeight: 400 }}> · bạn</span>}
                        </div>
                      </div>
                      <div className="m" style={{ fontSize: 12, color: "var(--muted)" }}>
                        {a.email}
                      </div>
                    </td>
                    <td>
                      <div>{a.role.name}</div>
                      <Badge tone={a.role.code === SUPER_ADMIN_ROLE ? "live" : "neutral"}>{a.role.code}</Badge>
                    </td>
                    <td>
                      <Badge tone={STATUS[a.status].tone}>{STATUS[a.status].label}</Badge>
                    </td>
                    <td style={{ color: "var(--muted)" }}>{formatDate(a.created_at)}</td>
                    <td>
                      <Access superOnly hide>
                        <div className="acts">
                          <IconButton
                            icon="edit"
                            label={protectedAcc ? "Không đổi vai trò tài khoản quản trị cao nhất / của bạn" : "Gán vai trò"}
                            disabled={protectedAcc}
                            onClick={() => setAssign(a)}
                          />
                          {a.status === "ACTIVE" ? (
                            <IconButton icon="lockSm" label={protectedAcc ? "Không khóa được tài khoản quản trị cao nhất / của bạn" : "Khóa tài khoản"} tone="red" disabled={protectedAcc} onClick={() => setLocking(a)} />
                          ) : (
                            <IconButton icon="unlock" label="Mở khóa" tone="green" disabled={protectedAcc} onClick={() => update.mutate({ admin: a, changes: { status: "ACTIVE" } })} />
                          )}
                        </div>
                      </Access>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </section>

      {assign && <AssignRoleModal admin={assign} roles={roles} onClose={() => setAssign(null)} />}
      {creating && (
        <SchemaFormModal
          eyebrow="CMS · Tài khoản"
          title="Tạo tài khoản"
          note="Đặt mật khẩu tạm và báo cho người dùng; họ nên đổi mật khẩu sau lần đăng nhập đầu."
          submitLabel="Tạo tài khoản"
          loading={create.isPending}
          fields={[
            { key: "full_name", label: "Họ tên", required: true },
            { key: "email", label: "Email", type: "email", required: true },
            { key: "password", label: "Mật khẩu tạm", type: "password", required: true, minLength: 8, hint: "tối thiểu 8 ký tự" },
            { key: "role", label: "Vai trò", type: "select", required: true, options: assignable.map((r) => ({ value: String(r.id), label: `${r.name} (${r.code})` })) },
          ]}
          onSubmit={(v) =>
            create.mutate(
              { email: String(v.email).trim(), full_name: String(v.full_name).trim(), password: String(v.password), role_id: Number(v.role) },
              { onSuccess: () => setCreating(false) },
            )
          }
          onClose={() => setCreating(false)}
        />
      )}
      {locking && (
        <ConfirmDialog
          title={`Khóa ${locking.full_name}`}
          eyebrow="Tài khoản"
          body={[`${locking.email} sẽ không đăng nhập được cho tới khi được mở khóa. Phiên đang mở hết hạn trong tối đa 15 phút.`]}
          confirmLabel="Khóa tài khoản"
          danger
          loading={update.isPending}
          onConfirm={() => update.mutate({ admin: locking, changes: { status: "LOCKED" } }, { onSuccess: () => setLocking(null) })}
          onClose={() => setLocking(null)}
        />
      )}
    </>
  );
}
