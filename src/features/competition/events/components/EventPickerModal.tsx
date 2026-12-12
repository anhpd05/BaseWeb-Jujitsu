"use client";

import { Badge, Button, EmptyState, ErrorState, LoadingState, Modal } from "@/components/ui";
import { useToast } from "@/store/toast";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import { useCurrentEvent, useEvents } from "../hooks";
import { useWorkspace } from "../store";
import { EventStatusBadge } from "./EventStatusBadge";

/** Hộp chọn giải đang làm việc (mở từ thanh trên): danh sách thẻ giải, bấm để chuyển phạm vi mọi màn sang giải đó. */
export function EventPickerModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const eventsQ = useEvents();
  const events = eventsQ.data;
  const { eventId } = useCurrentEvent();
  const setEventId = useWorkspace((s) => s.setEventId);
  const toast = useToast();

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      eyebrow="Giải đang làm việc"
      title="Chọn giải"
      note="Đổi giải sẽ tải lại phạm vi làm việc của mọi màn."
      actions={
        <Button variant="ghost" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      {eventsQ.isError ? (
        <ErrorState what="danh sách giải" onRetry={() => eventsQ.refetch()} />
      ) : !events ? (
        <LoadingState label="Đang tải danh sách giải…" />
      ) : events.length === 0 ? (
        <EmptyState title="Chưa có giải đấu">Tạo giải ở màn Giải đấu để bắt đầu.</EmptyState>
      ) : (
        <div className="evp-list">
          {events.map((e) => (
            <button
              key={e.id}
              type="button"
              className={cn("ev-card evp-card", e.id === eventId && "cur")}
              aria-pressed={e.id === eventId}
              onClick={() => {
                setEventId(e.id);
                onClose();
                toast(`Đã chuyển sang ${e.name}. Dữ liệu các màn tải lại theo giải này.`);
              }}
            >
              <div className="poster">
                <span className="k">{e.posterWord}</span>
                <div className="d">{formatDate(e.startTime).slice(0, 5)}</div>
              </div>
              <div className="bd">
                <div className="row">
                  <EventStatusBadge status={e.status} />
                  {e.id === eventId && <Badge tone="red-outline">Đang chọn</Badge>}
                </div>
                <div className="evp-name">{e.name}</div>
                <div className="evp-meta">
                  {formatDateTime(e.startTime)} · {e.locationName}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}
