"use client";

import { Alert, Button, Modal } from "@/components/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getVenueMatch, newOpenId } from "@/api/scoring/venue";
import { VENUE_MODE } from "@/lib/venue-mode";
import { useLiveStart } from "../hooks";
import { useLive } from "../store";

/**
 * Take a match onto the mat: becomes "fighting" and loads a fresh clock. Chế độ venue: laptop tạo snapshot trận và phát
 * cho mọi tab qua socket; vào lại trận đang chấm dở thì tiếp tục từ chỗ cũ.
 */
export function EnterScoreModal({ matchId, onClose, onEntered }: { matchId: string; onClose: () => void; onEntered: () => void }) {
  const { data: m } = useQuery({ queryKey: ["venue", "match", matchId], queryFn: () => getVenueMatch(matchId), networkMode: "always" });
  const enter = useLive((s) => s.enterMatch);
  const start = useLiveStart();
  // Một openId cho mọi lần bấm lại trong cùng hộp thoại (mạng chập, bấm hai lần).
  const [openId] = useState(newOpenId);
  if (!m) return null;

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`Trận #${m.bout}`}
      title="Vào chấm trận"
      note={VENUE_MODE ? "Trận đang chấm dở thì tiếp tục từ chỗ cũ." : "Đồng hồ và điểm của trận bắt đầu lại từ đầu."}
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button
            variant="primary"
            loading={start.isPending}
            onClick={() =>
              start.mutate(
                { matchId: m.id, openId },
                {
                  onSuccess: () => {
                    // Backend giả: store của tab đóng vai server nên tự nạp trận; chế độ venue thì socket đã gửi snapshot.
                    if (!VENUE_MODE) enter(m.id, m.bout);
                    onClose();
                    onEntered();
                  },
                },
              )
            }
          >
            Vào chấm
          </Button>
        </>
      }
    >
      <div className="hj-enter-cat">{m.categoryName}</div>
      <div className="hj-corners">
        <div className="hj-corner is-red">
          <small>Góc đỏ</small>
          <b>{m.red.name}</b>
          <span>{m.red.unit}</span>
        </div>
        <div className="hj-corner is-blue">
          <small>Góc xanh</small>
          <b>{m.blue.name}</b>
          <span>{m.blue.unit}</span>
        </div>
      </div>
      {m.resultType === "WALKOVER" && <Alert tone="warn" icon={null}>Trận đã có kết quả thắng do đối thủ vắng (WO) từ chốt cân.</Alert>}
    </Modal>
  );
}
