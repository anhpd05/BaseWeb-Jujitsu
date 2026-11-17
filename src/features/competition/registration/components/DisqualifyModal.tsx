"use client";

import { Alert, Button, KeyValue, Modal } from "@/components/ui";
import type { RegistrationDTO } from "@/api/competition/registrations";
import type { RegistrationActions } from "../hooks";

export function DisqualifyModal({ registration: r, actions, onClose }: { registration: RegistrationDTO; actions: RegistrationActions; onClose: () => void }) {
  const dq = actions.disqualify;
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Loại khỏi nội dung"
      title={r.athlete.fullName}
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="danger"
            fill
            loading={dq.isPending}
            onClick={() => dq.mutate({ id: r.id, name: r.athlete.fullName, category: r.category.name }, { onSuccess: onClose })}
          >
            Loại khỏi nội dung
          </Button>
        </>
      }
    >
      <KeyValue
        items={[
          ["Nội dung", r.category.name],
          ["Đơn vị", r.unit.name],
        ]}
      />
      <Alert tone="info">
        Hồ sơ chuyển sang <b>DISQUALIFIED</b> và vẫn được giữ lại. BTC có thể duyệt lại khi nghiệp vụ cho phép. Thao tác này không xóa hồ sơ.
      </Alert>
    </Modal>
  );
}
