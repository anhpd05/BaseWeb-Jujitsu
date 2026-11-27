"use client";

import { useRouter } from "next/navigation";
import { Badge, Button, Card, EmptyState, Gauge, Icon, PageHeader, SignatureBand } from "@/components/ui";
import { useToast } from "@/store/toast";
import { useCurrentEvent } from "@/features/competition/events";
import { formatDate } from "@/lib/format";
import { weekday } from "@/features/competition/schedule";
import { useWeighDays } from "../hooks";

/** Cân võ sĩ: one card per competition day (weigh lists come from the published schedule). */
export function WeighListView() {
  const router = useRouter();
  const toast = useToast();
  const { eventId } = useCurrentEvent();
  const { data: days, refetch, isLoading } = useWeighDays(eventId);
  if (isLoading) return null;

  const total = (days ?? []).reduce((a, d) => ({ w: a.w + d.stats.weighed, t: a.t + d.stats.total, p: a.p + d.stats.passed, f: a.f + d.stats.failed }), { w: 0, t: 0, p: 0, f: 0 });

  return (
    <>
      <PageHeader
        tag="CÂN KÝ"
        eyebrow="Sắp xếp & Thi đấu"
        title="Cân võ sĩ"
        subtitle="Danh sách cân dựng từ lịch đã công bố — theo góc đỏ/xanh của từng trận trong ngày. Số góc cần cân không đồng nghĩa số VĐV duy nhất."
        actions={
          <Button variant="ghost" icon="refresh" onClick={() => refetch().then(() => toast("Đã tải lại danh sách ngày cân."))}>
            Làm mới
          </Button>
        }
      />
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
      {!days && (
        <Card>
          <EmptyState title="Lịch chưa công bố">
            Cân được dựng từ lịch đã chốt, không lấy từ toàn bộ hồ sơ.
            <Button variant="primary" onClick={() => router.push("/btc/schedule")}>
              Đi tới Lịch thi đấu
            </Button>
          </EmptyState>
        </Card>
      )}
      <div className="wg-grid">
        {(days ?? []).map((d) => {
          const s = d.stats;
          const pct = s.total ? Math.round((s.weighed / s.total) * 100) : 0;
          return (
            <div key={d.day} className="card daycard">
              <div className="dc-top">
                <div>
                  <div className="eyebrow wg-eyebrow">Ngày thi đấu</div>
                  <div className="wg-daynum">NGÀY {d.day}</div>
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
                <Button variant="dark" onClick={() => router.push(`/btc/weighList/${d.day}`)}>
                  {"Mở ngày cân "}
                  <Icon name="chevron" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
