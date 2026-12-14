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
import { usePublicEvents } from "@/features/competition/public-site/hooks";
import { useMatCards, useSwitchEvent, useVenueContext } from "../hooks";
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
  const eventsQuery = usePublicEvents();
  // Chỉ giải đã công bố lịch mới kéo được về venue.
  const events = (eventsQuery.data ?? []).filter((e) => e.schedulePublishedAt);
  const [picked, setPicked] = useState<string | null>(null);
  // Ô chọn luôn có giải venue đang giữ (kể cả khi danh sách công khai lỗi hoặc giải đó đã bị ẩn), để chữ hiện trên ô
  // đúng với giải "Tải lịch" sẽ kéo.
  const options = events.map((e) => ({ value: e.id, label: e.name }));
  if (context && !options.some((o) => o.value === context.eventId)) options.unshift({ value: context.eventId, label: context.eventName });
  // Giải bàn đã chọn mà không còn trong ô (danh sách công khai đổi, giải bị ẩn) thì bỏ, để ô và nút "Tải lịch" cùng một giải.
  const eventId = (picked !== null && options.some((o) => o.value === picked) ? picked : null) ?? context?.eventId ?? events[0]?.id ?? "";
  const switchEvent = useSwitchEvent();
  // Giải trên ô chọn khác giải venue đang giữ: lịch bên dưới vẫn là giải cũ cho tới khi bấm "Tải lịch".
  const switching = eventId !== (context?.eventId ?? "");
  const days = context?.days ?? [];
  const [pickedDay, setPickedDay] = useState<number | null>(null);
  // Ngày đang xem: ngày bàn bấm nếu lịch còn ngày đó, không thì ngày đầu.
  const day = pickedDay !== null && days.some((d) => d.day === pickedDay) ? pickedDay : (days[0]?.day ?? 1);
  const mats = useMatCards(context?.eventId ?? "", day);
  const [entering, setEntering] = useState<string | null>(null);
  const loadedMats = !contextQuery.isError && !mats.isError && mats.data;
  const load = () =>
    switchEvent.mutate(eventId, {
      onSuccess: () => {
        setPicked(null);
        setPickedDay(null);
      },
    });

  return (
    <>
      <PageHeader
        eyebrow="Vận hành · Venue"
        title="Chọn sàn"
        subtitle={context ? `${context.eventName} · ${days.length} ngày thi đấu` : "Chọn giải rồi bấm “Tải lịch” để vào chấm."}
      />
      <FilterBar>
        <FilterItem label="Giải đấu">
          <Select aria-label="Chọn giải" value={eventId} onChange={(e) => setPicked(e.target.value)} options={options} />
        </FilterItem>
        <FilterItem width="auto">
          <Button variant={switching ? "primary" : undefined} icon="refresh" loading={switchEvent.isPending} disabled={!eventId} onClick={load}>
            Tải lịch
          </Button>
        </FilterItem>
      </FilterBar>
      {context && switching && <Alert>Đang xem lịch “{context.eventName}”. Bấm “Tải lịch” để chuyển sang giải đã chọn.</Alert>}
      {eventsQuery.isError && <Alert tone="warn">Không tải được danh sách giải (cần Internet). Lịch venue đang giữ vẫn chấm được.</Alert>}
      {days.length > 0 && (
        <Tabs items={days.map((d) => ({ value: String(d.day), label: `Ngày ${d.day} · ${formatDate(d.date)}` }))} value={String(day)} onChange={(value) => setPickedDay(+value)} />
      )}
      {contextQuery.isError ? (
        <ErrorState what="lịch thi đấu của venue" onRetry={() => void contextQuery.refetch()} />
      ) : contextQuery.isPending || (context && mats.isPending) ? (
        <Card><LoadingState label="Đang tải lịch thi đấu…" /></Card>
      ) : !context ? (
        <Card>
          <EmptyState title="Chưa chọn giải">
            Chọn giải ở ô phía trên rồi bấm “Tải lịch”. Venue kéo lịch mọi ngày đã công bố của giải.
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
            Ban tổ chức vừa sửa lịch thì bấm “Tải lịch” lại.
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
