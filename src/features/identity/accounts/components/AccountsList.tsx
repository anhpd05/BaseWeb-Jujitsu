"use client";

import { useState } from "react";
import { AdminList } from "@/components/patterns";
import { formatDate } from "@/lib/format";
import { useAdmins, useRoles } from "../hooks";
import { AssignRoleModal } from "./AssignRoleModal";

/** Hệ thống · Tài khoản admin */
export function AccountsList() {
  const { data: all = [] } = useAdmins();
  const { data: roles = [] } = useRoles();
  const [q, setQ] = useState("");
  const [assign, setAssign] = useState<string | null>(null);
  const rows = all.filter((a) => !q || a.username.toLowerCase().includes(q.toLowerCase()));
  const target = all.find((a) => a.username === assign);
  return (
    <>
      <AdminList
        kanji="TÀI KHOẢN"
        eyebrow="Hệ thống · Tài khoản nội bộ"
        title="Tài khoản nội bộ"
        subtitle="Tài khoản nội bộ (identity): BTC, nhân viên, trọng tài chính. Màn này chỉ gán vai trò — chưa có form tạo tài khoản/mật khẩu."
        search={{ value: q, onChange: setQ, placeholder: "Tìm username" }}
        cols={["Username", "Họ tên", "Vai trò", "Trạng thái", "Tạo ngày"]}
        rows={rows.map((a) => ({
          key: a.username,
          cells: [
            { t: a.username, mono: true },
            a.full_name,
            { t: a.role, s: a.desc },
            {
              badge: a.active ? { label: "Active", tone: "ok" } : { label: "Inactive", tone: "neutral" },
            },
            formatDate(a.created),
          ],
          onClick: () => setAssign(a.username),
          action: "Gán vai",
        }))}
        empty={false}
      />
      {target && <AssignRoleModal admin={target} roles={roles.map((r) => r.name)} onClose={() => setAssign(null)} />}
    </>
  );
}
