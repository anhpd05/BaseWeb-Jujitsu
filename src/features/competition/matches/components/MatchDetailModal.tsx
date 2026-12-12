"use client";

import { Access } from "@/components/layout/Access";
import { Badge, Button, ErrorState, KeyValue, LoadingState, Modal } from "@/components/ui";
import { PERMS } from "@/lib/permissions";
import { useMatch } from "../hooks";
import { boutLabel, dayLabel, MATCH_STATUS, scoreLabel } from "../model";
import { Corner } from "./Corner";

/** Xem thông tin trận; BTC có thể chuyển sang tra điểm hoặc sửa kết quả nếu có quyền. */
export function MatchDetailModal({ matchId, canEdit, onEdit, onScore, onClose }: { matchId: string; canEdit?: boolean; onEdit?: () => void; onScore?: () => void; onClose: () => void }) {
  const matchQ = useMatch(matchId);
  const m = matchQ.data;
  if (!m) {
    return (
      <Modal open onClose={onClose} title="Xem chi tiết trận">
        {matchQ.isError ? <ErrorState what="chi tiết trận" onRetry={() => matchQ.refetch()} /> : <LoadingState />}
      </Modal>
    );
  }
  const done = m.status === "FINISHED";
  const bout = boutLabel(m);
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={`${bout} · ${m.categoryName}`}
      title="Xem chi tiết trận"
      note=""
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Đóng
          </Button>
          {canEdit && (
            <>
              <Access perm={PERMS.MATCH_SCORES_VIEW} hide>
                <Button variant="ghost" icon="file" onClick={onScore}>
                  Truy xuất điểm
                </Button>
              </Access>
              <Access perm={PERMS.MATCHES_RECORD_RESULT} hide>
                <Button variant="dark" icon="edit" onClick={onEdit}>
                  Sửa kết quả
                </Button>
              </Access>
            </>
          )}
        </>
      }
    >
      <div className="split even match-corners">
        <Corner corner="red" side={m.red} meta={`${m.red.year} · ${m.red.unit}`} />
        <Corner corner="blue" side={m.blue} meta={`${m.blue.year} · ${m.blue.unit}`} />
      </div>
      <KeyValue
        items={[
          ["Số trận", bout],
          ["Vòng", m.roundLabel],
          ["Giờ / ngày", `${m.time ? `${m.time} · ${dayLabel(m)}` : "Chưa chốt giờ"} · ${m.slotName ?? "—"}`],
          ["Trạng thái", <Badge key="s" tone={MATCH_STATUS[m.status].tone}>{MATCH_STATUS[m.status].label}</Badge>],
          ["Điểm", scoreLabel(m), "num"],
          ["Góc thắng", done ? (m.winCorner === "RED" ? "Góc đỏ" : m.winCorner === "BLUE" ? "Góc xanh" : "Chưa có") : "Chưa có"],
          ["Phương thức", done ? m.resultText : "Chưa có"],
          ["Mô tả", m.winMethod || "Chưa có"],
          ["Kết thúc", m.finishRound ? `Hiệp ${m.finishRound} · ${m.finishTime || "—"}` : "Chưa có"],
          ["Trọng tài", m.referee || "Chưa phân công"],
        ]}
      />
    </Modal>
  );
}
