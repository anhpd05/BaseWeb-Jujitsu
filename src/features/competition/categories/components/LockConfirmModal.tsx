"use client";

import { Alert, Button, ConfirmDialog, Modal } from "@/components/ui";
import type { CategorySummary } from "@/api/competition/categories";
import { useSetLocked } from "../hooks";
import { bracketBadge, unlockBlocked } from "../model";

/** Xác nhận khóa/mở danh sách của nội dung; `onLocked` cho màn gọi tiếp tục cấu hình sơ đồ. */
export function LockConfirmModal({ category: c, onClose, onLocked }: { category: CategorySummary; onClose: () => void; onLocked?: () => void }) {
  const setLocked = useSetLocked();
  const locking = !c.isLocked;
  const blocked = unlockBlocked(c);
  const title = locking ? "Khóa danh sách" : "Mở khóa danh sách";
  const eyebrow = `${c.name} · ${c.code}`;

  if (blocked) {
    return (
      <Modal open onClose={onClose} eyebrow={eyebrow} title={title} size="sm" actions={<Button onClick={onClose}>Đóng</Button>}>
        <Alert tone="err" icon="unlock">
          {`${blocked} Nội dung đang ở trạng thái: ${bracketBadge(c).label}${c.progress === "live" ? ", đang thi đấu" : c.progress === "finished" ? ", đã kết thúc" : ""}.`}
        </Alert>
      </Modal>
    );
  }

  return (
    <ConfirmDialog
      title={title}
      eyebrow={eyebrow}
      danger={locking}
      loading={setLocked.isPending}
      confirmLabel={locking ? "Khóa danh sách" : "Mở khóa"}
      body={[
        `${c.approved} hồ sơ đã duyệt${c.pending ? ` · ${c.pending} chờ duyệt` : ""}.`,
        locking ? "Không thể thêm hoặc sửa đăng ký vào nội dung này cho đến khi BTC mở khóa. Sau khi khóa có thể cấu hình sơ đồ." : "Có thể thêm hoặc sửa đăng ký lại. Nội dung chưa có sơ đồ nên chưa ảnh hưởng đến thi đấu.",
        ...(locking && c.pending ? ["Còn hồ sơ chờ duyệt — nên xử lý trước khi chốt."] : []),
      ]}
      onClose={onClose}
      onConfirm={() => setLocked.mutate({ id: c.id, name: c.name, locked: locking }, {
        onSuccess: () => {
          onClose();
          if (locking) onLocked?.();
        },
      })}
    />
  );
}
