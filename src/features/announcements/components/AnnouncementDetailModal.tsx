"use client";

import { Button, Help, Modal } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import type { Announcement } from "../api";
import { ANNOUNCEMENT_TYPES } from "../model";

export function AnnouncementDetailModal({ announcement: n, onClose }: { announcement: Announcement; onClose: () => void }) {
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={`${ANNOUNCEMENT_TYPES[n.type].label} · ${formatDateTime(n.createdAt)}`}
      title={n.title}
      note=""
      actions={
        <Button variant="dark" icon="back" onClick={onClose}>
          Quay lại
        </Button>
      }
    >
      {n.image && (
        <div className="thumb" style={{ width: "100%", height: 220 }}>
          ẢNH ĐÍNH KÈM
        </div>
      )}
      {n.body ? <div style={{ fontSize: 14, lineHeight: 1.65, whiteSpace: "pre-wrap" }}>{n.body}</div> : <Help>Thông báo chỉ có ảnh.</Help>}
    </Modal>
  );
}
