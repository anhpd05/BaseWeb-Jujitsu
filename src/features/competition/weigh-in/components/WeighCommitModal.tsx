"use client";

import { Alert, Badge, Button, Modal, type BadgeTone } from "@/components/ui";
import { commitOutcomes, type WeighCorner, type WeighDayStats } from "@/api/competition/weigh-in";
import { useCommitWeighDay } from "../hooks";

const TONE: Record<string, BadgeTone> = { HELD: "pending", NO_WINNER: "red", WALKOVER: "ink" };
const KIND: Record<string, string> = { HELD: "Giữ chờ", NO_WINNER: "Giữ chờ · hai góc rớt", WALKOVER: "Thắng WO" };

/** Preview of what committing the day does (walkovers, no-winner, held matches) before confirming. */
export function WeighCommitModal({ eventId, day, corners, stats, onClose }: { eventId: string; day: number; corners: WeighCorner[]; stats: WeighDayStats; onClose: () => void }) {
  const commit = useCommitWeighDay();
  const outcomes = commitOutcomes(corners);
  const count = (k: string) => outcomes.filter((o) => o.kind === k).length;
  const affected = outcomes.filter((o) => o.kind !== "OK");
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      eyebrow="Cân võ sĩ"
      title={`Chốt cân ngày ${day}`}
      note="WO ghi thẳng vào trận và đẩy người thắng sang vòng sau."
      actions={
        <>
          <Button variant="ghost" onClick={onClose}>
            Hủy
          </Button>
          <Button variant="primary" icon="lockSm" loading={commit.isPending} onClick={() => commit.mutate({ eventId, day }, { onSuccess: onClose })}>
            Chốt cân ngày {day}
          </Button>
        </>
      }
    >
      <div className="kpis wg-kpis">
        {(
          [
            ["Rớt cân", stats.failed, "c-red"],
            ["Thắng WO", count("WALKOVER"), ""],
            ["Giữ chờ", count("HELD") + count("NO_WINNER"), ""],
          ] as const
        ).map(([l, v, c]) => (
          <div key={l} className="kpi">
            <span className="kl">{l}</span>
            <span className={`kval ${c}`}>{v}</span>
          </div>
        ))}
      </div>
      {stats.pending > 0 && (
        <Alert tone="warn" icon={null}>
          Còn {stats.pending} góc chưa cân — các trận liên quan sẽ được giữ chờ.
        </Alert>
      )}
      <div className="tw">
        <table className="tbl">
          <thead>
            <tr>
              <th>Trận</th>
              <th>Nội dung</th>
              <th>Hệ quả</th>
            </tr>
          </thead>
          <tbody>
            {affected.length === 0 ? (
              <tr>
                <td colSpan={3} className="wg-none">
                  Không có trận nào cần xử lý: mọi trận đã đủ hai góc đạt cân.
                </td>
              </tr>
            ) : (
              affected.map((o) => (
                <tr key={o.matchId}>
                  <td className="num">#{o.bout}</td>
                  <td className="wg-small">{o.category}</td>
                  <td>
                    <Badge tone={TONE[o.kind]}>{KIND[o.kind] ?? o.kind}</Badge> <span className="wg-small">{o.text}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}
