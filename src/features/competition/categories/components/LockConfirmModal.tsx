"use client";

import { Alert, Button, Modal } from "@/components/ui";
import type { CategorySummary } from "@/api/competition/categories";
import { useSetLocked } from "../hooks";

/** Lock or unlock a category's entry list. `onLocked` lets a caller continue (e.g. to bracket setup). */
export function LockConfirmModal({ category: c, onClose, onLocked }: { category: CategorySummary; onClose: () => void; onLocked?: () => void }) {
  const setLocked = useSetLocked();
  const locking = !c.isLocked;
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={c.code}
      title={locking ? "Khóa danh sách" : "Mở khóa danh sách"}
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant={locking ? "danger" : "dark"}
            fill={locking}
            loading={setLocked.isPending}
            onClick={() =>
              setLocked.mutate(
                { id: c.id, name: c.name, locked: locking },
                {
                  onSuccess: () => {
                    onClose();
                    if (locking) onLocked?.();
                  },
                },
              )
            }
          >
            {locking ? "Khóa danh sách" : "Mở khóa"}
          </Button>
        </>
      }
    >
      <p style={{ margin: 0, fontSize: 14 }}>
        <b>{c.name}</b> · {c.approved} đã duyệt{c.pending ? ` · ${c.pending} chờ duyệt` : ""}
      </p>
      {locking ? (
        <Alert tone="info" icon="lockSm">
          Ngừng thêm/sửa đăng ký vào nội dung này cho đến khi BTC mở khóa. Sau khi khóa có thể cấu hình sơ đồ.
          {c.pending ? " Còn hồ sơ chờ duyệt — nên xử lý trước khi chốt." : ""}
        </Alert>
      ) : (
        <Alert tone="warn" icon="unlock">
          Có thể thêm/sửa đăng ký lại. Nếu đã tạo sơ đồ, kiểm tra lại danh sách trước khi công khai.
        </Alert>
      )}
    </Modal>
  );
}
