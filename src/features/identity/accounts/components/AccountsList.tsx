"use client";

import { useState } from "react";
import { SchemaFormModal } from "@/components/patterns";
import { Badge, Button, ConfirmDialog, EmptyState, IconButton, PageHeader, SearchInput, SignatureBand, Table, Tabs, type BadgeTone } from "@/components/ui";
import { useSession } from "@/api/gateway";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Account } from "@/api/identity/accounts";
import { useAdmins, useInviteAccount, useRoles, useSetAccountActive } from "../hooks";
import { AssignRoleModal } from "./AssignRoleModal";

type Status = "active" | "invited" | "locked";
type Tab = Status | "all";

const statusOf = (a: Account): Status => (a.invited ? "invited" : a.active ? "active" : "locked");
const STATUS: Record<Status, { label: string; tone: BadgeTone }> = {
  active: { label: "Hoạt động", tone: "ok" },
  invited: { label: "Chờ kích hoạt", tone: "pending" },
  locked: { label: "Đã khóa", tone: "red" },
};

/** Hệ thống · Tài khoản & vai trò: invite, lock / unlock, activate, assign role. */
export function AccountsList() {
  const session = useSession();
  const { data: all = [] } = useAdmins();
  const { data: roles = [] } = useRoles();
  const invite = useInviteAccount();
  const setActive = useSetAccountActive();
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<Tab>("all");
  const [assign, setAssign] = useState<string | null>(null);
  const [inviting, setInviting] = useState(false);
  const [locking, setLocking] = useState<Account | null>(null);

  const key = q.trim().toLowerCase();
  const matched = all.filter((a) => !key || `${a.username} ${a.full_name} ${a.email ?? ""}`.toLowerCase().includes(key));
  const rows = matched.filter((a) => tab === "all" || statusOf(a) === tab);
  const count = (t: Tab) => matched.filter((a) => t === "all" || statusOf(a) === t).length;
  const rootRoles = new Set(roles.filter((r) => r.root).map((r) => r.name));
  const target = all.find((a) => a.username === assign);
  const me = session?.user.username;

  return (
    <>
      <PageHeader
        eyebrow="CMS · Hệ thống"
        title="Tài khoản & vai trò"
        subtitle="Tài khoản nội bộ (BTC, nhân viên, trọng tài chính). Quyền cấp theo vai trò, không theo từng người. Tài khoản bị khóa không đăng nhập được."
        actions={
          <Button variant="primary" icon="plus" onClick={() => setInviting(true)}>
            Mời tài khoản
          </Button>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Tài khoản", all.length, "ink"],
          ["Vai trò", roles.length, "ink"],
          ["Chờ kích hoạt", all.filter((a) => a.invited).length, "amber"],
          ["Đã khóa", all.filter((a) => statusOf(a) === "locked").length, "red"],
        ]}
      />
      <div className="toolbar">
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          items={[
            { value: "all", label: "Tất cả", count: count("all") },
            { value: "active", label: "Hoạt động", count: count("active") },
            { value: "invited", label: "Chờ kích hoạt", count: count("invited") },
            { value: "locked", label: "Đã khóa", count: count("locked") },
          ]}
        />
        <div style={{ width: 280 }}>
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, username, email" />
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
          <Table minWidth={900}>
            <thead>
              <tr>
                <th>Người dùng</th>
                <th>Username</th>
                <th>Vai trò</th>
                <th>Đăng nhập gần nhất</th>
                <th>Trạng thái</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const st = statusOf(a);
                const protectedAcc = rootRoles.has(a.role) || a.username === me;
                return (
                  <tr key={a.username} className="hov">
                    <td>
                      <div className="who">
                        <div className="n">
                          {a.full_name}
                          {a.username === me && <span style={{ color: "var(--red)", fontSize: 11.5, fontWeight: 400 }}> · bạn</span>}
                        </div>
                      </div>
                      <div className="m" style={{ fontSize: 12, color: "var(--muted)" }}>
                        {a.email ?? "—"}
                      </div>
                    </td>
                    <td className="mono">{a.username}</td>
                    <td>
                      <Badge tone={rootRoles.has(a.role) ? "live" : "neutral"}>{a.role}</Badge>
                    </td>
                    <td style={{ color: "var(--muted)" }}>{a.lastLogin ? formatDateTime(a.lastLogin) : `— · tạo ${formatDate(a.created)}`}</td>
                    <td>
                      <Badge tone={STATUS[st].tone}>{STATUS[st].label}</Badge>
                    </td>
                    <td>
                      <div className="acts">
                        <IconButton icon="edit" label="Gán vai trò" onClick={() => setAssign(a.username)} disabled={rootRoles.has(a.role)} />
                        {st === "invited" && (
                          <Button size="sm" icon="check" onClick={() => setActive.mutate({ username: a.username, active: true, invited: true })}>
                            Kích hoạt
                          </Button>
                        )}
                        {st === "active" && (
                          <IconButton icon="lockSm" label={protectedAcc ? "Không khóa được tài khoản gốc / của bạn" : "Khóa tài khoản"} tone="red" disabled={protectedAcc} onClick={() => setLocking(a)} />
                        )}
                        {st === "locked" && <IconButton icon="unlock" label="Mở khóa" tone="green" onClick={() => setActive.mutate({ username: a.username, active: true })} />}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </section>

      {target && <AssignRoleModal admin={target} roles={roles.filter((r) => !r.root).map((r) => r.name)} onClose={() => setAssign(null)} />}
      {inviting && (
        <SchemaFormModal
          eyebrow="CMS · Tài khoản"
          title="Mời tài khoản"
          note="Tài khoản chờ kích hoạt, chưa đăng nhập được. Mật khẩu ban đầu (mock): vijj2026."
          submitLabel="Gửi lời mời"
          loading={invite.isPending}
          fields={[
            { key: "full_name", label: "Họ tên", required: true },
            { key: "username", label: "Username", required: true, hint: "chữ thường, số, . _ -" },
            { key: "email", label: "Email", type: "email", required: true },
            { key: "role", label: "Vai trò", type: "select", required: true, options: roles.filter((r) => !r.root).map((r) => r.name) },
          ]}
          onSubmit={(v) => invite.mutate({ username: String(v.username), full_name: String(v.full_name), email: String(v.email), role: String(v.role) }, { onSuccess: () => setInviting(false) })}
          onClose={() => setInviting(false)}
        />
      )}
      {locking && (
        <ConfirmDialog
          title={`Khóa ${locking.full_name}`}
          eyebrow="Tài khoản"
          body={[`${locking.username} sẽ không đăng nhập được cho tới khi được mở khóa. Phiên đang mở hết hạn trong tối đa 15 phút.`]}
          confirmLabel="Khóa tài khoản"
          danger
          loading={setActive.isPending}
          onConfirm={() => setActive.mutate({ username: locking.username, active: false }, { onSuccess: () => setLocking(null) })}
          onClose={() => setLocking(null)}
        />
      )}
    </>
  );
}
