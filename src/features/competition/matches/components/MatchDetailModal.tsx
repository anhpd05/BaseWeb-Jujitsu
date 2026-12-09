"use client";

import { Access } from "@/components/layout/Access";
import { Badge, Button, KeyValue, Modal } from "@/components/ui";
import { PERMS } from "@/lib/permissions";
import { useMatch } from "../hooks";
import { boutLabel, dayLabel, MATCH_STATUS, scoreLabel } from "../model";
import { Corner } from "./Corner";

/** Read-only match card. BTC also gets "Truy xuất điểm" and "Sửa kết quả". */
export function MatchDetailModal({ matchId, canEdit, onEdit, onScore, onClose }: { matchId: string; canEdit?: boolean; onEdit?: () => void; onScore?: () => void; onClose: () => void }) {
  const { data: m } = useMatch(matchId);
  if (!m) return null;
  const done = m.status === "FINISHED";
  const bout = boutLabel(m);
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow={`Chi tiết trận · ${bout}`}
      title={m.categoryName}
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
      <div className="split even">
        <Corner corner="red" side={m.red} meta={`${m.red.year} · ${m.red.unit}`} nameStyle={{ fontSize: 15 }} />
        <Corner corner="blue" side={m.blue} meta={`${m.blue.year} · ${m.blue.unit}`} nameStyle={{ fontSize: 15 }} />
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
