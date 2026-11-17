"use client";

import { Alert, Button, Help, Modal } from "@/components/ui";
import type { RegistrationDTO } from "@/api/competition/registrations";
import type { RegistrationActions } from "../hooks";

/** Bulk approve: always every pending entry of the event, never just the filtered rows. */
export function ApproveAllModal({ eventId, pending, filtered, actions, onClose }: {
  eventId: string;
  pending: RegistrationDTO[];
  /** Whether filters are active on the screen (the dialog then reminds that they are ignored). */
  filtered: boolean;
  actions: RegistrationActions;
  onClose: () => void;
}) {
  const approveAll = actions.approveAll;
  const blocked = pending.filter((r) => r.category.isLocked).length;
  const byCategory = new Map<string, number>();
  pending.forEach((r) => byCategory.set(r.category.name, (byCategory.get(r.category.name) ?? 0) + 1));

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Duyệt hàng loạt"
      title={`Duyệt ${pending.length} hồ sơ chờ duyệt`}
      note="Mỗi hồ sơ được duyệt riêng; kết quả có thể thành công một phần."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="ok" fill icon="checkcheck" loading={approveAll.isPending} onClick={() => approveAll.mutate(eventId, { onSuccess: onClose })}>
            Duyệt {pending.length} hồ sơ
          </Button>
        </>
      }
    >
      <Alert tone="warn">
        <b>Phạm vi:</b> toàn bộ hồ sơ PENDING đã tải của giải đang chọn — <b>không</b> chỉ các dòng đang hiển thị theo bộ lọc.
        {filtered && " Bạn đang bật bộ lọc, nhưng thao tác vẫn áp dụng cho tất cả."}
      </Alert>
      <div className="stack" style={{ gap: 4 }}>
        <span className="lbl">Theo nội dung</span>
        {[...byCategory].map(([name, n]) => (
          <div key={name} className="row sb" style={{ fontSize: 13, borderBottom: "1px dashed var(--line)", padding: "4px 0" }}>
            <span>{name}</span>
            <b>{n}</b>
          </div>
        ))}
      </div>
      {blocked > 0 && <Help>{blocked} hồ sơ thuộc nội dung đã khóa sẽ bị máy chủ từ chối.</Help>}
    </Modal>
  );
}
