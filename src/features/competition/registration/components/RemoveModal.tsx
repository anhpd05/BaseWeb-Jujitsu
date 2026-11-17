"use client";

import { useState } from "react";
import { Alert, Button, Field, KeyValue, Modal, Textarea } from "@/components/ui";
import type { RegistrationDTO } from "@/api/competition/registrations";
import type { RegistrationActions } from "../hooks";

/** Removes an entry from the event (unlike "Loại", which keeps it on file). */
export function RemoveModal({ registration: r, actions, onClose }: { registration: RegistrationDTO; actions: RegistrationActions; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const remove = actions.remove;

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Gỡ hồ sơ khỏi giải"
      title={r.athlete.fullName}
      note="Khác với “Loại khỏi nội dung”."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="danger" fill icon="trash" loading={remove.isPending} onClick={() => remove.mutate({ id: r.id, reason }, { onSuccess: onClose })}>
            Gỡ hồ sơ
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
      <Field label="Lý do" hint="không bắt buộc">
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="VD: Ảnh CCCD không rõ, đề nghị nộp lại" />
      </Field>
      <Alert tone="warn">
        <div>Đơn vị vẫn thấy hồ sơ bị BTC gỡ kèm lý do (để trống sẽ hiện “Không ghi lý do”).</div>
        {r.isTeam && <div>Đây là hồ sơ trưởng nhóm: {r.members.length} thành viên đội bị gỡ theo.</div>}
        {r.status === "CONFIRMED" && <div>Hồ sơ đã duyệt — số VĐV đã duyệt của nội dung sẽ giảm.</div>}
        <div>
          <b>Không có nút hoàn tác.</b> Muốn thi lại, đơn vị phải đăng ký lại và chờ duyệt.
        </div>
      </Alert>
    </Modal>
  );
}
