"use client";

import { Badge, Button, Card, EmptyState, ErrorState, Gauge, LoadingState, PageHeader, SignatureBand } from "@/components/ui";
import { useToast } from "@/store/toast";
import { EventBoundary, useCurrentEvent } from "@/features/competition/events";
import { formatDate, percent } from "@/lib/format";
import { weekday } from "@/features/competition/schedule";
import { useWeighDays } from "../hooks";

/** Cân võ sĩ: mỗi ngày thi đấu có một thẻ theo lịch đã chốt, kèm tiến độ cân của các góc. */
export function WeighListView() {
  const toast = useToast();
  const ev = useCurrentEvent();
  const { data: days, refetch, isError } = useWeighDays(ev.eventId);
  const ready = !!ev.event && !ev.isError && !isError && days !== undefined;
  const header = (
    <PageHeader
      eyebrow={ev.event ? `Vận hành thi đấu · ${ev.event.name}` : "Vận hành thi đấu"}
      title="Cân võ sĩ"
      subtitle="Danh sách cân theo góc đỏ và góc xanh của từng trận đã xếp lịch. Một VĐV có thể xuất hiện ở nhiều trận."
      actions={ready && (
        <Button variant="ghost" icon="refresh" onClick={async () => {
          const result = await refetch();
          if (!result.isError) toast("Đã làm mới danh sách ngày cân.");
        }}>
          Làm mới
        </Button>
      )}
    />
  );

  if (!ready) {
    return (
      <>
        {header}
        <EventBoundary ev={ev}>
          {isError ? <ErrorState what="danh sách ngày cân" onRetry={() => refetch()} /> : <Card><LoadingState /></Card>}
        </EventBoundary>
      </>
    );
  }

  const total = (days ?? []).reduce((a, d) => ({ w: a.w + d.stats.weighed, t: a.t + d.stats.total, p: a.p + d.stats.passed, f: a.f + d.stats.failed }), { w: 0, t: 0, p: 0, f: 0 });

  return (
    <>
      {header}
      {days && (
        <SignatureBand
          kind="gauge"
          visual={<Gauge percent={total.t ? (total.w / total.t) * 100 : 0} size={168} />}
          stats={[
            ["Góc đã cân", `${total.w}/${total.t}`, "ink"],
            ["Đạt", total.p, "green"],
            ["Rớt cân", total.f, "red"],
            ["Ngày thi đấu", days.length, "ink"],
          ]}
          caption="Kim cân: tỷ lệ góc đã có kết quả cân trên toàn giải"
        />
      )}
      {!days?.length && (
        <Card>
          <EmptyState title={days ? "Chưa có ngày cân" : "Lịch chưa công bố"}>
            Chốt lịch có trận đấu để tạo danh sách cân theo ngày.
            <Button variant="primary" href="/btc/schedule">
              Đi tới Lịch thi đấu
            </Button>
          </EmptyState>
        </Card>
      )}
      <div className="wg-grid">
        {(days ?? []).map((d) => {
          const s = d.stats;
          const pct = percent(s.weighed, s.total);
          return (
            <div key={d.day} className="card daycard">
              <div className="dc-top">
                <div>
                  <div className="eyebrow wg-eyebrow">Ngày thi đấu</div>
                  <h2 className="wg-daynum">Ngày {d.day}</h2>
                  <div className="wg-date">
                    {weekday(d.date)} {formatDate(d.date)}
                  </div>
                </div>
                <div className="dc-g">
                  <Gauge percent={pct} size={64} />
                </div>
              </div>
              <div className="card-b stack wg-body">
                <div>{d.committed ? <Badge tone="ink">Đã chốt</Badge> : s.weighed ? <Badge tone="live">Đang cân</Badge> : <Badge tone="blue">Sắp tới</Badge>}</div>
                <div className="dc-stats">
                  {(
                    [
                      [d.mats, "Sàn"],
                      [d.matches, "Trận"],
                      [s.entered, "Đã nhập"],
                      [`${s.weighed}/${s.total}`, "Đã cân"],
                    ] as const
                  ).map(([v, l]) => (
                    <div key={l}>
                      <b>{v}</b>
                      <span>{l}</span>
                    </div>
                  ))}
                  <div>
                    <b className="c-red">{s.failed}</b>
                    <span>Rớt</span>
                  </div>
                </div>
                {s.tbd > 0 && <span className="fhelp">{s.tbd} góc chờ thắng trận nguồn — chưa tính như góc đã xác định.</span>}
                <Button variant="dark" href={`/btc/weighList/${d.day}`} icon="chevron">
                  Mở ngày cân
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
