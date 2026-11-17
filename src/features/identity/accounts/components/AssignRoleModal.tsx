"use client";

import { useState } from "react";
import { Button, Field, Modal, Select } from "@/components/ui";
import type { Account } from "@/api/identity/accounts";
import { useAssignRole } from "../hooks";

export function AssignRoleModal({ admin, roles, onClose }: { admin: Account; roles: string[]; onClose: () => void }) {
  const assign = useAssignRole();
  const [role, setRole] = useState(admin.role);
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      eyebrow={`Gán vai trò · ${admin.username}`}
      title={admin.full_name}
      note=""
      footerStart={<span />}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" loading={assign.isPending} onClick={() => assign.mutate({ username: admin.username, role }, { onSuccess: onClose })}>
            Lưu vai trò
          </Button>
        </>
      }
    >
      <Field label="Vai trò" as="div">
        <Select value={role} onChange={(e) => setRole(e.target.value)} options={roles.map((r) => ({ value: r, label: r }))} />
      </Field>
    </Modal>
  );
}
