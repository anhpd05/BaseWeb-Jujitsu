"use client";

import { Alert, Button, ErrorState, LoadingState, Modal } from "@/components/ui";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getVenueMatch, newOpenId } from "@/api/scoring/venue";
import { VENUE_MODE } from "@/lib/venue-mode";
import { useLiveStart } from "../hooks";
import { CORNERS } from "../model";
import { useLive } from "../store";
import { CornerCard } from "./CornerCard";

/**
 * Mở trận trên sàn và nạp đồng hồ. Laptop sân phát trạng thái qua socket; mở lại trận đang chấm thì tiếp tục từ chỗ cũ.
 */
export function EnterScoreModal({ matchId, onClose, onEntered }: { matchId: string; onClose: () => void; onEntered: () => void }) {
  const match = useQuery({ queryKey: ["venue", "match", matchId], queryFn: () => getVenueMatch(matchId), enabled: !!matchId, networkMode: "always" });
  const m = match.data;
  const enter = useLive((s) => s.enterMatch);
  const start = useLiveStart();
  // Một openId cho mọi lần bấm lại trong cùng hộp thoại (mạng chập, bấm hai lần).
  const [openId] = useState(newOpenId);
  if (match.isError || !m) {
    return (
      <Modal open onClose={onClose} title="Vào chấm trận">
        {match.isError ? <ErrorState what="trận đấu" onRetry={() => void match.refetch()} /> : <LoadingState label="Đang tải trận đấu…" />}
      </Modal>
    );
  }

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
        {CORNERS.map((corner) => <CornerCard key={corner} corner={corner} name={m[corner].name} unit={m[corner].unit} />)}
      </div>
      {m.resultType === "WALKOVER" && <Alert tone="warn" icon={null}>Trận đã có kết quả thắng do đối thủ vắng từ khi chốt cân.</Alert>}
    </Modal>
  );
}
