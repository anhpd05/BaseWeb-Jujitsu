"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button, Card, ConfirmDialog, EmptyState, ErrorState, FilterBar, FilterItem, LoadingState, PageHeader, Select, Tabs } from "@/components/ui";
import { EventStatusBadge, useCurrentEvent, useEndEvent, useEvents } from "@/features/competition/events";
import { Access } from "@/components/layout/Access";
import { useCan } from "@/context/AuthContext";
import { PERMS } from "@/lib/permissions";
import { VENUE_MODE } from "@/lib/venue-mode";
import { useDays } from "@/features/competition/matches";
import { formatDate, formatDateTime } from "@/lib/format";
import { useMatCards, useVenueContext } from "../hooks";
import { EnterScoreModal } from "./EnterScoreModal";
import { MatCardsGrid, MatsTimeline } from "./MatCardsGrid";

/** Chọn giải, ngày và sàn từ lịch đã công bố; laptop sân dùng lịch thi đấu đã đồng bộ. */
export function TournamentsView() {
  return VENUE_MODE ? <VenueTournaments /> : <CloudTournaments />;
}

const ENTER_SCORING = "/headjudge/scoreSystem";

function VenueTournaments() {
  const router = useRouter();
  const contextQuery = useVenueContext();
  const context = contextQuery.data;
  const mats = useMatCards(context?.eventId ?? "", context?.day ?? 1);
  const [entering, setEntering] = useState<string | null>(null);
  const loadedMats = !contextQuery.isError && !mats.isError && mats.data;

  return (
    <>
      <PageHeader
        eyebrow="Vận hành · Laptop sân"
        title="Chọn sàn"
        subtitle={context ? `${context.eventName} · Ngày ${context.day} · ${formatDate(context.date)}` : "Chọn sàn thi đấu để vào chấm."}
      />
      {contextQuery.isError ? (
        <ErrorState what="lịch thi đấu trên laptop sân" onRetry={() => void contextQuery.refetch()} />
      ) : contextQuery.isPending || (context && mats.isPending) ? (
        <Card><LoadingState label="Đang tải lịch thi đấu…" /></Card>
      ) : !context ? (
        <Card>
          <EmptyState title="Chưa có lịch thi đấu trên laptop sân">
            Kết nối Internet và nhờ Ban tổ chức đồng bộ lịch thi đấu cho laptop sân, sau đó thử lại.
            <Button icon="refresh" onClick={() => void contextQuery.refetch()}>Thử lại</Button>
          </EmptyState>
        </Card>
      ) : mats.isError ? (
        <ErrorState what="danh sách sàn" onRetry={() => void mats.refetch()} />
      ) : loadedMats && loadedMats.length > 0 ? (
        <>
          <MatsTimeline mats={loadedMats} />
          <MatCardsGrid mats={loadedMats} onEnter={setEntering} />
        </>
      ) : (
        <Card>
          <EmptyState title="Ngày này chưa có sàn nào">
            Nếu Ban tổ chức vừa cập nhật lịch, hãy đồng bộ lịch thi đấu cho laptop sân rồi thử lại.
            <Button icon="refresh" onClick={() => void mats.refetch()}>Thử lại</Button>
          </EmptyState>
        </Card>
      )}
      {entering && <EnterScoreModal matchId={entering} onClose={() => setEntering(null)} onEntered={() => router.push(ENTER_SCORING)} />}
    </>
  );
}

function CloudTournaments() {
  const router = useRouter();
  const eventsQuery = useEvents();
  const allEvents = eventsQuery.data ?? [];
  const { event: current } = useCurrentEvent();
  const [picked, setPicked] = useState<string | null>(null);
  // Giải sắp diễn ra chỉ hiện khi đã được chọn trên thanh trên hoặc tại màn này.
  const events = allEvents.filter((e) => e.status !== "UPCOMING" || e.id === picked || e.id === current?.id);
  const eventId = picked ?? current?.id ?? events.find((e) => e.status === "LIVE")?.id ?? events[0]?.id ?? "";
  const [day, setDay] = useState(1);
  const [ending, setEnding] = useState(false);
  const [entering, setEntering] = useState<string | null>(null);
  const end = useEndEvent();
  const event = allEvents.find((e) => e.id === eventId);
  const published = !!event?.schedulePublishedAt;
  const mats = useMatCards(published ? eventId : "", day);
  const canListDays = useCan(PERMS.SCHEDULES_DAYS);
  const days = useDays(published ? eventId : "");
  const daysLoading = canListDays && days.isPending;
  const daysError = canListDays && days.isError;
  const loadedMats = published && !eventsQuery.isError && !daysError && !daysLoading && !mats.isError && mats.data;

  return (
    <>
      <PageHeader
        eyebrow={event ? <>Vận hành · <EventStatusBadge status={event.status} /></> : "Vận hành"}
        title="Chọn sàn"
        subtitle={event ? `${event.name} · ${formatDateTime(event.startTime)} · ${event.locationName} · ${event.locationAddress}` : "Chọn giải, ngày thi đấu và sàn để vào chấm."}
      />
      {loadedMats && loadedMats.length > 0 && <MatsTimeline mats={loadedMats} />}
      {published && canListDays && days.data && days.data.length > 0 && (
        <Tabs items={days.data.map((d) => ({ value: String(d.day), label: `Ngày ${d.day} · ${formatDate(d.date)}` }))} value={String(day)} onChange={(value) => setDay(+value)} />
      )}
      {!eventsQuery.isError && events.length > 0 && (
        <FilterBar>
          <FilterItem label="Giải đấu">
            <Select aria-label="Chọn giải" value={eventId} onChange={(e) => setPicked(e.target.value)} options={events.map((e) => ({ value: e.id, label: e.name }))} />
          </FilterItem>
        </FilterBar>
      )}
      {eventsQuery.isError ? (
        <ErrorState what="danh sách giải" onRetry={() => void eventsQuery.refetch()} />
      ) : eventsQuery.isPending ? (
        <Card><LoadingState label="Đang tải danh sách giải…" /></Card>
      ) : !event ? (
        <Card>
          <EmptyState title="Chưa có giải để vận hành">
            Khi Ban tổ chức mở giải và công bố lịch, giải sẽ hiện ở đây.
            <Button icon="refresh" onClick={() => void eventsQuery.refetch()}>Thử lại</Button>
          </EmptyState>
        </Card>
      ) : !published ? (
        <Card>
          <EmptyState title="Ban tổ chức chưa công bố lịch">Chọn giải khác hoặc chờ Ban tổ chức công bố lịch cho giải này.</EmptyState>
        </Card>
      ) : daysError || mats.isError ? (
        <ErrorState what={daysError ? "danh sách ngày thi đấu" : "danh sách sàn"} onRetry={() => {
          if (daysError) void days.refetch();
          if (mats.isError) void mats.refetch();
        }} />
      ) : daysLoading || mats.isPending ? (
        <Card><LoadingState label="Đang tải sàn thi đấu…" /></Card>
      ) : mats.data && mats.data.length > 0 ? (
        <MatCardsGrid mats={mats.data} onEnter={setEntering} />
      ) : (
        <Card>
          <EmptyState title="Ngày này chưa có sàn nào">
            {canListDays && (days.data?.length ?? 0) > 1 ? "Chọn ngày thi đấu khác ở thanh trên." : "Liên hệ Ban tổ chức để kiểm tra lịch đã công bố."}
          </EmptyState>
        </Card>
      )}
      {!eventsQuery.isError && event?.status === "LIVE" && (
        <Access perm={PERMS.EVENTS_UPDATE} hide>
          <Card>
            <Alert
              tone="warn"
              action={<Button variant="danger" icon="flagSm" onClick={() => setEnding(true)}>Kết thúc giải</Button>}
            >
              Chỉ kết thúc giải khi mọi sàn đã xong. Đăng ký, xếp lịch và chấm điểm sẽ đóng lại; kết quả, sơ đồ và hồ sơ được giữ nguyên.
            </Alert>
          </Card>
        </Access>
      )}
      {entering && <EnterScoreModal matchId={entering} onClose={() => setEntering(null)} onEntered={() => router.push(ENTER_SCORING)} />}
      {ending && event && (
        <ConfirmDialog
          title="Kết thúc giải"
          eyebrow={event.name}
          danger
          loading={end.isPending}
          confirmLabel="Kết thúc giải"
          body={["Kết quả, sơ đồ và bản chụp hồ sơ được giữ nguyên. Các nghiệp vụ của giải (đăng ký, xếp lịch, chấm điểm) đóng lại.", "Không hoàn tác được."]}
          onClose={() => setEnding(false)}
          onConfirm={() => end.mutate({ id: event.id, name: event.name }, { onSuccess: () => setEnding(false) })}
        />
      )}
    </>
  );
}
