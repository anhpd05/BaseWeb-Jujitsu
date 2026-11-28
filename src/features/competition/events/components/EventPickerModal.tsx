"use client";

import { Badge, Button, Modal } from "@/components/ui";
import { useToast } from "@/store/toast";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import { useCurrentEvent, useEvents } from "../hooks";
import { useWorkspace } from "../store";
import { EventStatusBadge } from "./EventStatusBadge";

export function EventPickerModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data: events = [] } = useEvents();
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
      <div className="stack" style={{ gap: 10 }}>
        {events.map((e) => (
          <button
            key={e.id}
            type="button"
            className={cn("ev-card", e.id === eventId && "cur")}
            style={{ gridTemplateColumns: "110px minmax(0,1fr)", textAlign: "left", cursor: "pointer", padding: 0, font: "inherit", color: "inherit" }}
            onClick={() => {
              setEventId(e.id);
              onClose();
              toast(`Đã chuyển sang ${e.name}. Dữ liệu các màn tải lại theo giải này.`);
            }}
          >
            <div className="poster" style={{ minHeight: 96, padding: 10 }}>
              <span className="k" style={{ fontSize: 60 }}>
                {e.posterWord}
              </span>
              <div className="d" style={{ fontSize: 24 }}>
                {formatDate(e.startTime).slice(0, 5)}
              </div>
            </div>
            <div className="bd" style={{ padding: "12px 16px", gap: 4 }}>
              <div className="row" style={{ gap: 6 }}>
                <EventStatusBadge status={e.status} />
                {e.id === eventId && <Badge tone="red-outline">Đang chọn</Badge>}
              </div>
              <div style={{ fontFamily: "var(--f-display)", fontSize: 19, textTransform: "uppercase", lineHeight: 1.15, fontWeight: 700 }}>{e.name}</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>
                {formatDateTime(e.startTime)} · {e.locationName}
              </div>
            </div>
          </button>
        ))}
      </div>
    </Modal>
  );
}
