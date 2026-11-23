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

  const total = (days ?? []).reduce((a, d) => ({ w: a.w + d.stats.weighed, t: a.t + d.stats.total, f: a.f + d.stats.failed }), { w: 0, t: 0, f: 0 });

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
            ["Góc đã cân", `${total.w}/${total.t}`],
            ["Rớt cân", total.f],
            ["Ngày thi đấu", days.length],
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
      <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(360px,1fr))" }}>
        {(days ?? []).map((d) => {
          const s = d.stats;
          const pct = s.total ? Math.round((s.weighed / s.total) * 100) : 0;
          return (
            <div key={d.day} className="card daycard">
              <div className="dc-top">
                <div>
                  <div className="eyebrow" style={{ color: "var(--faint)" }}>
                    Ngày thi đấu
                  </div>
                  <div style={{ fontFamily: "var(--f-display)", fontSize: 38.4, lineHeight: 1, fontWeight: 700 }}>NGÀY {d.day}</div>
                  <div style={{ fontSize: 12.5, color: "var(--faint)" }}>
                    {weekday(d.date)} {formatDate(d.date)}
                  </div>
                </div>
                <div className="dc-g">
                  <Gauge percent={pct} size={64} />
                </div>
              </div>
              <div className="card-b stack" style={{ gap: 10 }}>
                <div className="row sb">
                  {d.committed ? <Badge tone="ink">Đã chốt</Badge> : s.weighed ? <Badge tone="live">Đang cân</Badge> : <Badge tone="blue">Sắp tới</Badge>}
                  <span style={{ fontSize: 12, color: "var(--muted)" }}>
                    <Icon name="clock" />
                    {" Giờ cân "}
                    06:30 – 08:00
                  </span>
                </div>
                <div style={{ fontSize: 12.5, color: "var(--ink2)" }}>Phòng cân 1 · Nhà thi đấu Hà Nội</div>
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
                <div className="prog" style={{ height: 6 }}>
                  <i style={{ width: `${pct}%`, background: "var(--red)" }} />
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
