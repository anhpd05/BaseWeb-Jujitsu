"use client";

import { Access } from "@/components/layout/Access";
import { Button, Card, ErrorState, EmptyState, LoadingState, Modal, WarnChip } from "@/components/ui";
import { genderLabel, initials } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { CategorySummary } from "@/api/competition/categories";
import { useApprovedList } from "../hooks";
import { unlockBlocked } from "../model";

const LIMIT = 50;

/** Danh sách VĐV đã duyệt của một nội dung (tối đa 50 người đầu), kèm nút khóa / mở khóa nội dung. */
export function ApprovedListModal({ category: c, onClose, onToggleLock }: { category: CategorySummary; onClose: () => void; onToggleLock: () => void }) {
  const { data: people, isPending, isError, refetch } = useApprovedList(c.eventId, c.id);
  const blocked = unlockBlocked(c);
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={`${c.name} · ${c.code}`}
      title="VĐV đã duyệt"
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
          <Access perm={c.isLocked ? PERMS.CATEGORIES_UNLOCK : PERMS.CATEGORIES_LOCK} hide>
            <Button variant="dark" icon="lockSm" disabled={!!blocked} title={blocked ?? undefined} onClick={onToggleLock}>
              {c.isLocked ? "Mở khóa nội dung" : "Khóa nội dung"}
            </Button>
          </Access>
        </>
      }
    >
      {isPending && <LoadingState label="Đang tải danh sách VĐV đã duyệt…" />}
      {isError && <ErrorState what="danh sách VĐV đã duyệt" onRetry={() => refetch()} />}
      {!isError && people && (
        <>
          <div className="row sb">
            <span className="lk-people-head">
              Tổng <b>{people.length}</b> hồ sơ/người đã duyệt
            </span>
            {people.length > LIMIT && <WarnChip icon={false}>Chỉ hiển thị 50 người đầu</WarnChip>}
          </div>
          {people.length === 0 && <EmptyState title="Chưa có VĐV đã duyệt">Duyệt hồ sơ ở màn Xác nhận đăng ký, VĐV sẽ hiện ở đây.</EmptyState>}
          <Card>
            {people.slice(0, LIMIT).map((p, i) => (
              <div key={i} className={`lrow lk-person${p.role === "Thành viên" ? " is-member" : ""}`}>
                <div className="av" style={{ background: p.color }} aria-hidden="true">
                  {initials(p.name)}
                </div>
                <div className="grow">
                  <div className="lk-person-name">{p.name}</div>
                  <div className="lk-person-meta">
                    {p.dob ? p.dob.slice(0, 4) : "—"} · {genderLabel(p.gender)} · {p.unit}
                  </div>
                </div>
                <span className="tag">{p.role}</span>
              </div>
            ))}
          </Card>
        </>
      )}
    </Modal>
  );
}
