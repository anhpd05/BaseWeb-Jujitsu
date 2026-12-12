"use client";

import { ConfirmDialog } from "@/components/ui";
import type { RegistrationDTO } from "@/api/competition/registrations";
import type { RegistrationActions } from "../hooks";

/** Loại một hồ sơ đã duyệt khỏi nội dung: hồ sơ vẫn được giữ và có thể duyệt lại. */
export function DisqualifyModal({ registration: r, actions, onClose }: { registration: RegistrationDTO; actions: RegistrationActions; onClose: () => void }) {
  const dq = actions.disqualify;
  return (
    <ConfirmDialog
      title="Loại khỏi nội dung"
      eyebrow={r.athlete.fullName}
      body={[
        `${r.category.name} · ${r.unit.name}`,
        <>Hồ sơ chuyển sang trạng thái <b>Đã loại</b> và vẫn được giữ lại. BTC có thể duyệt lại khi đủ điều kiện. Thao tác này không xóa hồ sơ.</>,
      ]}
      confirmLabel="Loại khỏi nội dung"
      danger
      loading={dq.isPending}
      onConfirm={() => dq.mutate({ id: r.id, name: r.athlete.fullName, category: r.category.name }, { onSuccess: onClose })}
      onClose={onClose}
    />
  );
}
