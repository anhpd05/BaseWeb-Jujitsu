"use client";

import type { MatCard } from "@/api/scoring/venue";
import { Badge, Button, Card, CardBody, Icon } from "@/components/ui";
import { TimelineBand } from "@/features/competition/schedule";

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
        <Card key={m.slotId} className="hj-mat">
          <div className="hj-mat-h">
            <div className="hj-mat-t">
              <h2 className="h2">{m.name}</h2>
              <span className="mono">{m.timeRange}</span>
            </div>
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
            <div className="hj-bar" role="img" aria-label={`Đã đấu ${m.done} trên ${m.total} trận`}>
              <i style={{ width: `${Math.round((m.done / Math.max(1, m.total)) * 100)}%` }} />
            </div>
          </div>
          <CardBody className="hj-mat-b">
            <div className="hj-mat-s">
              <span className="lbl">{m.live ? `Đang chấm · Trận #${m.next?.bout}` : m.next ? `Trận kế tiếp · #${m.next.bout}` : "Hết hàng đợi"}</span>
              {m.live && <Badge tone="live">Đang chấm</Badge>}
            </div>
            {!m.next && <div className="hj-mat-done">Sàn đã đấu xong, không còn trận trong hàng đợi.</div>}
            {m.next && (
              <>
                <div className="hj-corners">
                  <div className="hj-corner is-red">
                    <small>Góc đỏ</small>
                    <b>{m.next.red.name}</b>
                    <span>{m.next.red.unit}</span>
                  </div>
                  <div className="hj-corner is-blue">
                    <small>Góc xanh</small>
                    <b>{m.next.blue.name}</b>
                    <span>{m.next.blue.unit}</span>
                  </div>
                </div>
                <div className="hj-mat-c">{`${m.next.category} · ${m.next.round}`}</div>
                <Button variant="primary" size="lg" onClick={() => onEnter(m.next!.id)}>
                  <Icon name="swords" />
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
