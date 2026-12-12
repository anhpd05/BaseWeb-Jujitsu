"use client";

import { Button, KeyValue, Modal } from "@/components/ui";
import type { CategorySummary } from "@/api/competition/categories";
import { useSetLocked } from "../hooks";

/** Nhắc BTC khóa danh sách đã duyệt trước khi tạo sơ đồ cho nội dung. */
export function LockRequiredModal({ category: c, onClose, onLocked }: { category: CategorySummary; onClose: () => void; onLocked: () => void }) {
  const setLocked = useSetLocked();
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={c.name}
      title="Khóa danh sách trước khi tạo sơ đồ"
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Để sau
          </Button>
          <Button
            variant="dark"
            icon="lockSm"
            loading={setLocked.isPending}
            onClick={() => setLocked.mutate({ id: c.id, name: c.name, locked: true }, { onSuccess: onLocked })}
          >
            Khóa rồi tiếp tục
          </Button>
        </>
      }
    >
      <p className="confirm-p">
        Sơ đồ được tạo từ danh sách VĐV đã duyệt. Cần chốt (khóa) danh sách trước khi tạo sơ đồ để đăng ký không thay đổi giữa chừng.
      </p>
      <KeyValue
        items={[
          ["Đã duyệt", `${c.approved} VĐV`],
          ["Chờ duyệt", `${c.pending} hồ sơ`],
        ]}
      />
      <Button variant="ghost" icon="chevron" href={`/btc/lock?target=${c.id}`}>Mở màn Khóa danh sách</Button>
    </Modal>
  );
}
