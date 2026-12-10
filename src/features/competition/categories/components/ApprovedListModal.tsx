"use client";

import { Button, EmptyState, Modal } from "@/components/ui";
import { genderLabel, initials } from "@/lib/format";
import type { CategorySummary } from "@/api/competition/categories";
import { useApprovedList } from "../hooks";
import { unlockBlocked } from "../model";

const LIMIT = 50;

export function ApprovedListModal({ category: c, onClose, onToggleLock }: { category: CategorySummary; onClose: () => void; onToggleLock: () => void }) {
  const { data: people = [] } = useApprovedList(c.eventId, c.id);
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={`VĐV đã duyệt · ${c.code}`}
      title={c.name}
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
          <Button variant="dark" icon="lockSm" disabled={!!unlockBlocked(c)} title={unlockBlocked(c) ?? undefined} onClick={onToggleLock}>
            {c.isLocked ? "Mở khóa nội dung" : "Khóa nội dung"}
          </Button>
        </>
      }
    >
      <div className="row sb">
        <span style={{ fontSize: 13 }}>
          Tổng <b>{people.length}</b> hồ sơ/người đã duyệt
        </span>
        {people.length > LIMIT && <span className="wchip">Chỉ hiển thị 50 người đầu</span>}
      </div>
      {people.length === 0 && <EmptyState title="">Chưa có VĐV nào được duyệt.</EmptyState>}
      <div className="card">
        {people.slice(0, LIMIT).map((p, i) => (
          <div key={i} className="lrow" style={{ paddingLeft: p.role === "Thành viên" ? 40 : 18 }}>
            <div className="av" style={{ background: p.color, width: 30, height: 30 }}>
              {initials(p.name)}
            </div>
            <div className="grow">
              <div style={{ fontWeight: 600, fontSize: 13 }}>{p.name}</div>
              <div style={{ fontSize: 11, color: "var(--muted)" }}>
                {p.dob ? p.dob.slice(0, 4) : "—"} · {genderLabel(p.gender)} · {p.unit}
              </div>
            </div>
            <span className="tag">{p.role}</span>
          </div>
        ))}
      </div>
    </Modal>
  );
}
