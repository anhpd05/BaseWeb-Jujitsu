"use client";

import { Alert, Button, Modal } from "@/components/ui";
import { useMatch } from "@/features/competition/matches";
import { useLiveStart } from "../hooks";
import { useLive } from "../store";

/** Take a match onto the mat: becomes "fighting" and loads a fresh clock. */
export function EnterScoreModal({ matchId, onClose, onEntered }: { matchId: string; onClose: () => void; onEntered: () => void }) {
  const { data: m } = useMatch(matchId);
  const enter = useLive((s) => s.enterMatch);
  const start = useLiveStart();
  if (!m) return null;

  return (
    <Modal
      open
      onClose={onClose}
      eyebrow={`Trận #${m.bout}`}
      title="Vào chấm trận"
      note="Engine chấm MMA hiện tại — luật Jujitsu chưa chốt."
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
                { matchId: m.id, bout: m.bout },
                {
                  onSuccess: () => {
                    enter(m.id, m.bout);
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
      <div style={{ fontSize: 13, color: "var(--muted)" }}>{m.categoryName}</div>
      <div className="cnr red">
        <span className="bar" />
        <span className="n">{m.red.name}</span>
      </div>
      <div className="cnr blue">
        <span className="bar" />
        <span className="n">{m.blue.name}</span>
      </div>
      {m.resultType === "WALKOVER" && <Alert tone="warn" icon={null}>Trận đã có kết quả WALKOVER từ chốt cân.</Alert>}
    </Modal>
  );
}
