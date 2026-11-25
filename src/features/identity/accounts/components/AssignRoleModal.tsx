"use client";

import { useState } from "react";
import { Button, Field, Modal, Select } from "@/components/ui";
import type { IAdminAccount, IRole } from "@/api/identity/accounts";
import { useUpdateAdmin } from "../hooks";

// Hộp thoại gán vai trò cho một tài khoản (chỉ SUPER_ADMIN mở được); danh sách chọn bỏ vai trò quản trị cao nhất vì BE không cho gán.
export function AssignRoleModal({ admin, roles, onClose }: { admin: IAdminAccount; roles: IRole[]; onClose: () => void }) {
  const update = useUpdateAdmin();
  const assignable = roles.filter((r) => r.code !== "SUPER_ADMIN");
  const [roleId, setRoleId] = useState(String(admin.role.id));
  const chosen = assignable.find((r) => String(r.id) === roleId);
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      eyebrow={`Gán vai trò · ${admin.email}`}
      title={admin.full_name}
      note=""
      footerStart={<span />}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="primary"
            loading={update.isPending}
            disabled={!chosen || chosen.id === admin.role.id}
            onClick={() => chosen && update.mutate({ admin, changes: { role_id: chosen.id }, roleName: chosen.name }, { onSuccess: onClose })}
          >
            Lưu vai trò
          </Button>
        </>
      }
    >
      <Field label="Vai trò" as="div">
        <Select value={roleId} onChange={(e) => setRoleId(e.target.value)} options={assignable.map((r) => ({ value: String(r.id), label: `${r.name} (${r.code})` }))} />
      </Field>
    </Modal>
  );
}
