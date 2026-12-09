"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, CardBody, ConfirmDialog, EmptyState, Icon, PageHeader, Select, Tabs } from "@/components/ui";
import { EventStatusBadge, useCurrentEvent, useEndEvent, useEvents } from "@/features/competition/events";
import { Access } from "@/components/layout/Access";
import { PERMS } from "@/lib/permissions";
import { useDays } from "@/features/competition/matches";
import { TimelineBand } from "@/features/competition/schedule";
import { formatDate, formatDateTime } from "@/lib/format";
import { useMatCards } from "../hooks";
import { EnterScoreModal } from "./EnterScoreModal";

/** HJ-01 · Chọn giải & sàn: pick the event, competition day and mat to run. Only the schedule BTC published is accepted. */
export function TournamentsView() {
  const router = useRouter();
  const { data: allEvents = [], isPending } = useEvents();
  const { event: current } = useCurrentEvent();
  const [picked, setPicked] = useState<string | null>(null);
  // Giải chưa diễn ra chỉ hiện khi đang được chọn (giải làm việc trên topbar hoặc vừa chọn); mặc định: giải làm việc, rồi giải đang diễn ra.
  const events = allEvents.filter((e) => e.status !== "UPCOMING" || e.id === picked || e.id === current?.id);
  const eventId = picked ?? current?.id ?? events.find((e) => e.status === "LIVE")?.id ?? events[0]?.id ?? "";
  const [day, setDay] = useState(1);
  const [ending, setEnding] = useState(false);
  const [entering, setEntering] = useState<string | null>(null);
  const end = useEndEvent();
  const ev = allEvents.find((e) => e.id === eventId);
  const { data: mats = [] } = useMatCards(eventId, day);
  const { data: days = [] } = useDays(eventId);
  if (!ev)
    return isPending ? null : (
      <>
        <PageHeader eyebrow="Vận hành" title="Chọn sàn" subtitle="Chọn giải, ngày thi đấu và sàn để vào chấm." />
        <Card>
          <EmptyState title="Chưa có giải để vận hành">Khi Ban tổ chức mở giải và công bố lịch, giải hiện ở đây để chọn sàn.</EmptyState>
        </Card>
      </>
    );
  const published = !!ev.schedulePublishedAt;

  return (
    <>
      <PageHeader
        eyebrow={
          <>
            {"Vận hành · "}
            <EventStatusBadge status={ev.status} />
          </>
        }
        title="Chọn sàn"
        subtitle={`${ev.name} · ${formatDateTime(ev.startTime)} · ${ev.locationName} · ${ev.locationAddress}`}
        actions={
          <div className="hj-pick">
            <Select aria-label="Chọn giải" value={eventId} onChange={(e) => setPicked(e.target.value)} options={events.map((e) => ({ value: e.id, label: e.name }))} />
          </div>
        }
      />
      {published && mats.length > 0 && (
        <TimelineBand
          rows={mats.map((m) => ({ n: m.timeline.count, done: m.timeline.started }))}
          stats={[
            ["Sàn trong ngày", mats.length, "blue"],
            ["Trận trong ngày", mats.reduce((n, m) => n + m.total, 0), "ink"],
            ["Đã đấu", mats.reduce((n, m) => n + m.done, 0), "green"],
            ["Đang chấm", mats.filter((m) => m.live).length, "red"],
          ]}
        />
      )}

      {!published && (
        <Card>
          <EmptyState title="Ban tổ chức chưa công bố lịch">
            Chỉ nhận lịch đã chốt từ Ban tổ chức. Khi lịch được công bố, các sàn của giải hiện ở đây; nếu cần, chọn giải khác ở góc trên bên phải.
          </EmptyState>
        </Card>
      )}

      {published && (
        <>
          <Tabs items={days.map((d) => ({ value: String(d.day), label: `Ngày ${d.day} · ${formatDate(d.date)}` }))} value={String(day)} onChange={(v) => setDay(+v)} />
          {mats.length === 0 ? (
            <Card>
              <EmptyState title="Ngày này chưa có sàn nào">Chọn ngày thi đấu khác ở thanh trên.</EmptyState>
            </Card>
          ) : (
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
                        <Button variant="primary" size="lg" onClick={() => setEntering(m.next!.id)}>
                          <Icon name="swords" />
                          Vào chấm
                        </Button>
                      </>
                    )}
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {ev.status === "LIVE" && (
        <Access perm={PERMS.EVENTS_UPDATE} hide>
          <div className="hj-endrow">
            <div>
              <b>Kết thúc giải</b>
              <span>Khi mọi sàn đã xong: đóng đăng ký, xếp lịch và chấm điểm của giải. Kết quả, sơ đồ và hồ sơ được giữ nguyên.</span>
            </div>
            <Button variant="danger" icon="flagSm" onClick={() => setEnding(true)}>
              Kết thúc giải
            </Button>
          </div>
        </Access>
      )}

      {entering && <EnterScoreModal matchId={entering} onClose={() => setEntering(null)} onEntered={() => router.push("/headjudge/scoreSystem")} />}
      {ending && (
        <ConfirmDialog
          title="Kết thúc giải"
          eyebrow={ev.name}
          danger
          loading={end.isPending}
          confirmLabel="Kết thúc giải"
          body={["Kết quả, sơ đồ và bản chụp hồ sơ được giữ nguyên. Các nghiệp vụ của giải (đăng ký, xếp lịch, chấm điểm) đóng lại.", "Không hoàn tác được."]}
          onClose={() => setEnding(false)}
          onConfirm={() => end.mutate({ id: ev.id, name: ev.name }, { onSuccess: () => setEnding(false) })}
        />
      )}
    </>
  );
}
