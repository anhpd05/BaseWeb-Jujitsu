"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card, ConfirmDialog, EmptyState, PageHeader, Select, Tabs } from "@/components/ui";
import { EventStatusBadge, useCurrentEvent, useEndEvent, useEvents } from "@/features/competition/events";
import { Access } from "@/components/layout/Access";
import { PERMS } from "@/lib/permissions";
import { VENUE_MODE } from "@/lib/venue-mode";
import { useDays } from "@/features/competition/matches";
import { formatDate, formatDateTime } from "@/lib/format";
import { useMatCards, useVenueContext } from "../hooks";
import { EnterScoreModal } from "./EnterScoreModal";
import { MatCardsGrid, MatsTimeline } from "./MatCardsGrid";

/**
 * HJ-01 · Chọn giải & sàn: pick the event, competition day and mat to run. Only the schedule BTC published is accepted.
 * Chế độ venue: giải và ngày là của gói ngày trên laptop, không hỏi cloud (mất Internet vẫn mở được).
 */
export function TournamentsView() {
  return VENUE_MODE ? <VenueTournaments /> : <CloudTournaments />;
}

const enterScoring = "/headjudge/scoreSystem";

function VenueTournaments() {
  const router = useRouter();
  const { data: context, isPending } = useVenueContext();
  const { data: mats = [] } = useMatCards(context?.eventId ?? "", context?.day ?? 1);
  const [entering, setEntering] = useState<string | null>(null);
  if (!context)
    return isPending ? null : (
      <>
        <PageHeader eyebrow="Vận hành · Laptop sân" title="Chọn sàn" subtitle="Laptop chưa có gói ngày thi đấu." />
        <Card>
          <EmptyState title="Chưa có gói ngày">
            Lúc còn Internet, kéo gói ngày bằng lệnh pull của scoring-venue rồi khởi động lại venue; các sàn của ngày hiện ở đây.
          </EmptyState>
        </Card>
      </>
    );

  return (
    <>
      <PageHeader eyebrow="Vận hành · Laptop sân" title="Chọn sàn" subtitle={`${context.eventName} · Ngày ${context.day} · ${formatDate(context.date)}`} />
      {mats.length > 0 && <MatsTimeline mats={mats} />}
      {mats.length === 0 ? (
        <Card>
          <EmptyState title="Ngày này chưa có sàn nào">Gói ngày trên laptop không có sàn. Kéo lại gói ngày nếu Ban tổ chức vừa công bố lại lịch.</EmptyState>
        </Card>
      ) : (
        <MatCardsGrid mats={mats} onEnter={setEntering} />
      )}
      {entering && <EnterScoreModal matchId={entering} onClose={() => setEntering(null)} onEntered={() => router.push(enterScoring)} />}
    </>
  );
}

function CloudTournaments() {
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
      {published && mats.length > 0 && <MatsTimeline mats={mats} />}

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
            <MatCardsGrid mats={mats} onEnter={setEntering} />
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

      {entering && <EnterScoreModal matchId={entering} onClose={() => setEntering(null)} onEntered={() => router.push(enterScoring)} />}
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
