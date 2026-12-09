"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Button, Card, Chips, EmptyState, FilterBar, FilterItem, LinkButton, PageHeader, SearchInput } from "@/components/ui";
import { useCurrentEvent } from "@/features/competition/events";
import { MATCH_STATUS, useMatches, type MatchDTO } from "@/features/competition/matches";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import type { BoardSlot } from "@/api/competition/schedule";
import { useSchedule } from "../hooks";
import { timeAt } from "../model";
import { QueueItem } from "./QueueItem";
import { ScheduleTimeline } from "./ScheduleTimeline";

/** The spectator schedule as last published; BTC sees it as a preview. */
export function PublishedScheduleView() {
  const router = useRouter();
  const { event, eventId } = useCurrentEvent();
  const { data: s } = useSchedule(eventId);
  const { data: matches = [] } = useMatches(eventId);
  const [day, setDay] = useState(1);
  const [slot, setSlot] = useState("all");
  const [q, setQ] = useState("");
  if (!s || !event) return null;

  const byId = new Map(matches.map((m) => [m.id, m]));
  const published = !!event.schedulePublishedAt;
  // GET lịch trả hàng đợi NHÁP; hàng đợi đã chốt là các trận có slotId của sàn, theo queuePosition.
  const publishedQueue = (slotId: string) =>
    matches
      .filter((m) => m.slotId === slotId)
      .sort((a, b) => (a.queuePosition ?? Infinity) - (b.queuePosition ?? Infinity))
      .map((m) => m.id);
  const daySlots: BoardSlot[] = s.slots.filter((x) => x.day === day).map((x) => ({ ...x, queue: publishedQueue(x.slotId) }));
  const query = q.trim().toLowerCase();
  const show = (m: MatchDTO) => !query || [m.red, m.blue].some((x) => x.known && x.name.toLowerCase().includes(query));

  return (
    <>
      <PageHeader
        back={{ label: "Bảng xếp sàn", onClick: () => router.push("/btc/schedule") }}
        eyebrow="Xem trước màn khán giả"
        title="Lịch thi đấu"
        subtitle={
          <>
            {event.name}
            {published && ` · Lịch chốt lúc ${formatDateTime(event.schedulePublishedAt)} · giờ là giờ dự kiến`}
          </>
        }
      />
      {published && <ScheduleTimeline slots={daySlots} byId={byId} />}
      {!published ? (
        <Card>
          <EmptyState title="BTC chưa công bố lịch">
            Lịch sàn sẽ hiện ở đây sau khi BTC chốt lịch giải {event.name}.
            <Button variant="primary" onClick={() => router.push("/btc/schedule")}>
              Về bảng xếp sàn để chốt lịch
            </Button>
          </EmptyState>
        </Card>
      ) : (
        <>
          <div className="tabs">
            {s.days.map((d) => (
              <button
                key={d.day}
                type="button"
                className={cn("tab", d.day === day && "on")}
                aria-pressed={d.day === day}
                onClick={() => {
                  setDay(d.day);
                  setSlot("all");
                }}
              >
                Ngày {d.day} · {formatDate(d.date)}
              </button>
            ))}
          </div>
          <FilterBar>
            <FilterItem label="Tìm VĐV" width="lg">
              <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên VĐV" aria-label="Tìm VĐV" />
            </FilterItem>
            <FilterItem label="Sàn" width="auto">
              <Chips value={slot} onChange={setSlot} options={[{ value: "all", label: "Mọi sàn" }, ...daySlots.map((x) => ({ value: x.slotId, label: x.name }))]} />
            </FilterItem>
          </FilterBar>
          <div className="mats">
            {daySlots
              .filter((x) => slot === "all" || x.slotId === slot)
              .map((col) => {
                const items = col.queue.map((id, i) => ({ m: byId.get(id), i })).filter((x): x is { m: MatchDTO; i: number } => !!x.m && show(x.m));
                const cur = col.queue.map((id) => byId.get(id)).find((m) => m?.status === "FIGHTING");
                return (
                  <Card key={col.slotId}>
                    <div className="mat-h">
                      <div className="row sb">
                        <span className="nm">{col.name}</span>
                        <span className="sc-count">{items.length} trận</span>
                      </div>
                      <div className="meta">{cur ? <Badge tone="live">Đang đấu trận #{cur.bout}</Badge> : <span>Chưa có trận đang đấu</span>}</div>
                    </div>
                    {items.length === 0 && (
                      <div className="sc-empty">
                        {query ? (
                          <>
                            Không có trận khớp “{q.trim()}”. <LinkButton onClick={() => setQ("")}>Xóa lọc</LinkButton>
                          </>
                        ) : (
                          "Sàn chưa có trận."
                        )}
                      </div>
                    )}
                    {items.map(({ m, i }) => (
                      <QueueItem key={m.id} m={m} time={m.time ?? timeAt(col, i)} fullUnit actions={<Badge tone={MATCH_STATUS[m.status].tone}>{MATCH_STATUS[m.status].label}</Badge>} />
                    ))}
                  </Card>
                );
              })}
          </div>
        </>
      )}
    </>
  );
}
