"use client";

import type { MatCard } from "@/api/scoring/venue";
import { Badge, Button, Card, CardBody, CardHeader, EmptyState, Progress } from "@/components/ui";
import { TimelineBand } from "@/features/competition/schedule";
import { CORNERS } from "../model";
import { CornerCard } from "./CornerCard";

/** Dải tiến độ cả ngày phía trên các thẻ sàn. */
export function MatsTimeline({ mats }: { mats: MatCard[] }) {
  return (
    <TimelineBand
      rows={mats.map((m) => ({ n: m.timeline.count, done: m.timeline.started }))}
      stats={[
        ["Sàn trong ngày", mats.length, "blue"],
        ["Trận trong ngày", mats.reduce((n, m) => n + m.total, 0), "ink"],
        ["Đã đấu", mats.reduce((n, m) => n + m.done, 0), "green"],
        ["Đang chấm", mats.filter((m) => m.live).length, "red"],
      ]}
    />
  );
}

/** Thẻ các sàn của ngày: tiến độ hàng chờ, trận đang chấm hoặc trận kế, nút "Vào chấm". */
export function MatCardsGrid({ mats, onEnter }: { mats: MatCard[]; onEnter: (matchId: string) => void }) {
  return (
    <div className="hj-mats">
      {mats.map((m) => (
        <Card key={m.slotId}>
          <CardHeader title={m.name} actions={<span className="mono">{m.timeRange}</span>} />
          <CardBody className="hj-mat-b">
            <div className="hj-mat-meta">
              <span>
                <b>{m.total}</b> trận
              </span>
              <span>
                <b>{m.done}</b> đã đấu
              </span>
              <span>
                <b>{m.waiting}</b> chờ
              </span>
            </div>
            <div role="img" aria-label={`Đã đấu ${m.done} trên ${m.total} trận`}>
              <Progress value={Math.round((m.done / Math.max(1, m.total)) * 100)} />
            </div>
            <div className="hj-mat-s">
              <span className="lbl">{m.next ? `${m.live ? "Trận hiện tại" : "Trận kế tiếp"} · #${m.next.bout}` : "Hết hàng đợi"}</span>
              {m.live && <Badge tone="live">Đang chấm</Badge>}
            </div>
            {!m.next && <EmptyState title="Không còn trận trong hàng đợi" />}
            {m.next && (
              <>
                <div className="hj-corners">
                  {CORNERS.map((corner) => <CornerCard key={corner} corner={corner} name={m.next![corner].name} unit={m.next![corner].unit} />)}
                </div>
                <div className="hj-mat-c">{`${m.next.category} · ${m.next.round}`}</div>
                <Button size="lg" icon="swords" onClick={() => onEnter(m.next!.id)}>
                  Vào chấm
                </Button>
              </>
            )}
          </CardBody>
        </Card>
      ))}
    </div>
  );
}
