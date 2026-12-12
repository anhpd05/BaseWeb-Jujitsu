"use client";

import { ConfirmDialog } from "@/components/ui";
import type { EventSummary } from "@/api/competition/events";
import { useEndEvent } from "../hooks";

/** Xác nhận kết thúc giải; nhắc hệ quả với đăng ký, xếp lịch và định danh VĐV. */
export function EndEventModal({ event: e, otherLive, onClose }: { event: EventSummary; otherLive: boolean; onClose: () => void }) {
  const end = useEndEvent();
  return (
    <ConfirmDialog
      title="Kết thúc giải"
      eyebrow={e.name}
      danger
      confirmLabel="Kết thúc giải"
      loading={end.isPending}
      onConfirm={() => end.mutate({ id: e.id, name: e.name }, { onSuccess: onClose })}
      onClose={onClose}
      body={[
        "Kết quả, sơ đồ và bản chụp hồ sơ được giữ nguyên. Các nghiệp vụ của giải (đăng ký, xếp lịch, chấm điểm) đóng lại.",
        <>
          VĐV tham gia giải được sửa lại thông tin định danh <b>nếu không còn giải nào khác đang diễn ra</b>.
          {otherLive && " Hiện còn giải khác đang diễn ra — VĐV có ở giải đó vẫn bị khóa định danh."}
        </>,
      ]}
    />
  );
}
