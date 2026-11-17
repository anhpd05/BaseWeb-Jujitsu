"use client";

import { useRouter } from "next/navigation";
import { Button, KeyValue, LinkButton, Modal } from "@/components/ui";
import type { CategorySummary } from "@/api/competition/categories";
import { useSetLocked } from "../hooks";

/** Shown when BTC tries to build a bracket for a category whose entry list is still open. */
export function LockRequiredModal({ category: c, onClose, onLocked }: { category: CategorySummary; onClose: () => void; onLocked: () => void }) {
  const router = useRouter();
  const setLocked = useSetLocked();
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Cần khóa danh sách"
      title={c.name}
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
      <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.55 }}>
        Sơ đồ được tạo từ danh sách VĐV đã duyệt. Cần chốt (khóa) danh sách trước khi tạo sơ đồ để đăng ký không thay đổi giữa chừng.
      </p>
      <KeyValue
        items={[
          ["Đã duyệt", `${c.approved} VĐV`],
          ["Chờ duyệt", `${c.pending} hồ sơ`],
        ]}
      />
      <LinkButton onClick={() => router.push(`/btc/lock?target=${c.id}`)}>Mở màn Khóa danh sách với nội dung này →</LinkButton>
    </Modal>
  );
}
