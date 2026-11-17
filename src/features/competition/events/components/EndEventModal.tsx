"use client";

import { Button, Modal } from "@/components/ui";
import type { EventSummary } from "@/api/competition/events";
import { useEndEvent } from "../hooks";

export function EndEventModal({ event: e, otherLive, onClose }: { event: EventSummary; otherLive: boolean; onClose: () => void }) {
  const end = useEndEvent();
  return (
    <Modal
      open
      onClose={onClose}
      eyebrow="Kết thúc giải"
      title={e.name}
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="danger" fill icon="flagSm" loading={end.isPending} onClick={() => end.mutate({ id: e.id, name: e.name }, { onSuccess: onClose })}>
            Kết thúc giải
          </Button>
        </>
      }
    >
      <div className="stack" style={{ gap: 8, fontSize: 13.5, lineHeight: 1.55, color: "var(--ink2)" }}>
        <div>Kết quả, sơ đồ và bản chụp hồ sơ được giữ nguyên. Các nghiệp vụ của giải (đăng ký, xếp lịch, chấm điểm) đóng lại.</div>
        <div>
          VĐV tham gia giải được sửa lại thông tin định danh <b>nếu không còn giải nào khác đang diễn ra</b>.
          {otherLive && " Hiện còn giải khác đang diễn ra — VĐV có ở giải đó vẫn bị khóa định danh."}
        </div>
      </div>
    </Modal>
  );
}
