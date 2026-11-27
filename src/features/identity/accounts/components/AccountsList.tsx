"use client";

import { useState } from "react";
import { SchemaFormModal } from "@/components/patterns";
import { Access } from "@/components/layout/Access";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardFooter,
  ConfirmDialog,
  EmptyState,
  FilterBar,
  FilterItem,
  IconButton,
  PageHeader,
  Pager,
  PersonCell,
  SearchInput,
  SignatureBand,
  Table,
  Tabs,
  usePagination,
  type BadgeTone,
} from "@/components/ui";
import { useAuth, useIsSuperAdmin } from "@/context/AuthContext";
import { formatDate, initials } from "@/lib/format";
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
  const { data: all = [], isPending, isError, refetch } = useAdmins();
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
  const page = usePagination(rows, 10, `${key}|${tab}`);
  const locked = all.filter((a) => a.status === "LOCKED").length;
  const clearFilters = () => {
    setQ("");
    setTab("all");
  };

  return (
    <>
      <PageHeader
        eyebrow="Hệ thống"
        title="Tài khoản nội bộ"
        subtitle="Tài khoản của BTC, nhân viên và trọng tài chính. Quyền cấp theo vai trò, không theo từng người; tài khoản bị khóa không đăng nhập được."
        actions={
          <Access superOnly hide>
            <Button variant="primary" size="lg" icon="plus" onClick={() => setCreating(true)}>
              {" Tạo tài khoản"}
            </Button>
          </Access>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Tài khoản", all.length, "ink"],
          ["Vai trò đang dùng", new Set(all.map((a) => a.role.code)).size, "blue"],
          ["Hoạt động", all.length - locked, "green"],
          ["Đã khóa", locked, locked > 0 ? "red" : "ink"],
        ]}
      />
      {isError && (
        <Alert
          tone="err"
          action={
            <Button size="sm" onClick={() => refetch()}>
              Thử lại
            </Button>
          }
        >
          Không tải được danh sách tài khoản.
        </Alert>
      )}
      <FilterBar>
        <FilterItem label="Tìm kiếm" width="lg">
          <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Họ tên, email" aria-label="Tìm tài khoản theo họ tên hoặc email" />
        </FilterItem>
      </FilterBar>
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { value: "all", label: "Tất cả", count: count("all") },
          { value: "ACTIVE", label: "Hoạt động", count: count("ACTIVE") },
          { value: "LOCKED", label: "Đã khóa", count: count("LOCKED") },
        ]}
      />
      <Card>
        {isPending ? (
          <EmptyState title="Đang tải tài khoản…" />
        ) : isError ? null : rows.length === 0 ? (
          all.length === 0 ? (
            <EmptyState title="Chưa có tài khoản nội bộ">
              <Access superOnly hide>
                Tạo tài khoản đầu tiên rồi gán vai trò cho người đó.
                <Button variant="ghost" size="sm" icon="plus" onClick={() => setCreating(true)}>
                  Tạo tài khoản
                </Button>
              </Access>
            </EmptyState>
          ) : (
            <EmptyState title={key ? `Không có tài khoản khớp “${q.trim()}”` : "Không có tài khoản ở mục này"}>
              Đổi từ khóa hoặc chọn mục khác để xem tài khoản.
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Xóa bộ lọc
              </Button>
            </EmptyState>
          )
        ) : (
          <>
            <Table minWidth={760}>
              <thead>
                <tr>
                  <th>Người dùng</th>
                  <th>Vai trò</th>
                  <th>Trạng thái</th>
                  <th className="r">Ngày tạo</th>
                  <Access superOnly hide>
                    <th className="r">Thao tác</th>
                  </Access>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((a) => {
                  const isMe = a.id === user?.id;
                  const protectedAcc = isMe || a.role.code === SUPER_ADMIN_ROLE;
                  return (
                    <tr key={a.id} className="hov">
                      <td>
                        <PersonCell
                          initials={initials(a.full_name)}
                          name={
                            <>
                              {a.full_name}
                              {isMe && (
                                <Badge tone="outline" className="as-me">
                                  Bạn
                                </Badge>
                              )}
                            </>
                          }
                          meta={a.email}
                        />
                      </td>
                      <td>
                        <div className="as-role">
                          <b>{a.role.name}</b>
                          <small className="mono">{a.role.code}</small>
                        </div>
                      </td>
                      <td>
                        <Badge tone={STATUS[a.status].tone}>{STATUS[a.status].label}</Badge>
                      </td>
                      <td className="r as-date">{formatDate(a.created_at)}</td>
                      <Access superOnly hide>
                        <td>
                          <div className="acts">
                            <IconButton
                              icon="edit"
                              label={protectedAcc ? "Không đổi vai trò tài khoản quản trị cao nhất / của bạn" : `Gán vai trò cho ${a.full_name}`}
                              disabled={protectedAcc}
                              onClick={() => setAssign(a)}
                            />
                            {a.status === "ACTIVE" ? (
                              <IconButton
                                icon="lockSm"
                                label={protectedAcc ? "Không khóa được tài khoản quản trị cao nhất / của bạn" : `Khóa tài khoản ${a.full_name}`}
                                tone="red"
                                disabled={protectedAcc}
                                onClick={() => setLocking(a)}
                              />
                            ) : (
                              <IconButton icon="unlock" label={`Mở khóa ${a.full_name}`} tone="green" disabled={protectedAcc} onClick={() => update.mutate({ admin: a, changes: { status: "ACTIVE" } })} />
                            )}
                          </div>
                        </td>
                      </Access>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
            <CardFooter className="as-foot">
              <Pager p={page} />
            </CardFooter>
          </>
        )}
      </Card>

      {assign && <AssignRoleModal admin={assign} roles={roles} onClose={() => setAssign(null)} />}
      {creating && (
        <SchemaFormModal
          eyebrow="Tài khoản nội bộ"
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
