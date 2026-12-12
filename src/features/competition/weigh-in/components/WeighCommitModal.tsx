"use client";

import { Alert, Badge, Button, KpiStrip, Modal, Table, type BadgeTone } from "@/components/ui";
import { commitOutcomes, type WeighCorner, type WeighDayStats } from "@/api/competition/weigh-in";
import { useCommitWeighDay } from "../hooks";

const TONE: Record<string, BadgeTone> = { HELD: "pending", NO_WINNER: "red", WALKOVER: "ink" };
const KIND: Record<string, string> = { HELD: "Chưa chốt được", NO_WINNER: "Hai góc rớt cân", WALKOVER: "Xử thắng" };

/** Xem các trận bị ảnh hưởng trước khi chốt cân ngày thi đấu. */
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
      eyebrow={`Ngày ${day} · Cân võ sĩ`}
      title="Chốt cân"
      note="Kết quả xử thắng được ghi vào trận; người thắng vào vòng sau."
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
      <KpiStrip items={[
        { label: "Rớt cân", value: stats.failed, tone: "red" },
        { label: "Xử thắng", value: count("WALKOVER") },
        { label: "Chưa xử lý", value: count("HELD") + count("NO_WINNER") },
      ]} />
      {stats.pending > 0 && (
        <Alert tone="warn" icon={null}>
          Còn {stats.pending} góc chưa cân — các trận liên quan chưa được chốt.
        </Alert>
      )}
      <Table minWidth={536}>
          <thead>
            <tr>
              <th className="stt" scope="col">STT</th>
              <th>Trận</th>
              <th>Nội dung</th>
              <th>Hệ quả</th>
            </tr>
          </thead>
          <tbody>
            {affected.length === 0 ? (
              <tr>
                <td colSpan={4} className="wg-none">
                  Không có trận nào cần xử lý: mọi trận đã đủ hai góc đạt cân.
                </td>
              </tr>
            ) : (
              affected.map((o, i) => (
                <tr key={o.matchId}>
                  <td className="stt">{i + 1}</td>
                  <td className="num">#{o.bout}</td>
                  <td className="wg-small">{o.category}</td>
                  <td>
                    <Badge tone={TONE[o.kind]}>{KIND[o.kind] ?? o.kind}</Badge> <span className="wg-small">{o.text}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
      </Table>
    </Modal>
  );
}
