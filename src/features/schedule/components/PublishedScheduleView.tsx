"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Badge, Card, Chips, EmptyState, Icon, PageHeader, SearchInput } from "@/components/ui";
import { useCurrentEvent } from "@/features/events";
import { MATCH_STATUS, useMatches, type MatchDTO } from "@/features/matches";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime } from "@/lib/format";
import { useSchedule } from "../hooks";
import { timeAt } from "../model";
import { ScheduleTimeline } from "./ScheduleTimeline";

type Viewer = { role: "btc" } | { role: "clb"; unitId: number };

/** The spectator schedule as last published. BTC sees it as a preview; clubs can filter to their athletes. */
export function PublishedScheduleView({ viewer }: { viewer: Viewer }) {
  const router = useRouter();
  const { event, eventId } = useCurrentEvent({ forClub: viewer.role === "clb" });
  const { data: s } = useSchedule(eventId);
  const { data: matches = [] } = useMatches(eventId);
  const [day, setDay] = useState(1);
  const [slot, setSlot] = useState("all");
  const [q, setQ] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  if (!s || !event) return null;

  const clb = viewer.role === "clb";
  const mine = clb ? viewer.unitId : null;
  const byId = new Map(matches.map((m) => [m.id, m]));
  const published = !!event.schedulePublishedAt;
  const daySlots = s.slots.filter((x) => x.day === day);
  const query = q.trim().toLowerCase();
  const show = (m: MatchDTO) =>
    (!query || [m.red, m.blue].some((x) => x.known && x.name.toLowerCase().includes(query))) && (!onlyMine || [m.red.unitId, m.blue.unitId].includes(mine));

  return (
    <>
      {!clb && (
        <button type="button" className="back" onClick={() => router.push("/btc/schedule")}>
          <Icon name="back" />
          {" Bảng xếp sàn"}
        </button>
      )}
      <PageHeader
        tag="LỊCH"
        eyebrow={clb ? "Thi đấu" : "Xem trước màn khán giả"}
        title="Lịch thi đấu"
        subtitle={
          <>
            {event.name}
            {published && ` · Lịch chốt lúc ${formatDateTime(event.schedulePublishedAt)} · giờ là giờ dự kiến`}
          </>
        }
      />
      {published && <ScheduleTimeline day={day} slots={daySlots} byId={byId} />}
      {!published ? (
        <Card>
          <EmptyState title="BTC chưa công bố lịch">Lịch sàn sẽ hiện ở đây sau khi BTC chốt lịch giải {event.name}.</EmptyState>
        </Card>
      ) : (
        <>
          <div className="tabs">
            {s.days.map((d) => (
              <button
                key={d.day}
                type="button"
                className={cn("tab", d.day === day && "on")}
                onClick={() => {
                  setDay(d.day);
                  setSlot("all");
                }}
              >
                Ngày {d.day} · {formatDate(d.date)}
              </button>
            ))}
          </div>
          <div className="row sb">
            <div className="row">
              <div style={{ width: "min(300px,100%)" }}>
                <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm VĐV" />
              </div>
              {clb && (
                <button type="button" className={cn("chip", onlyMine && "on")} onClick={() => setOnlyMine(!onlyMine)}>
                  Chỉ VĐV đơn vị tôi
                </button>
              )}
            </div>
            <Chips value={slot} onChange={setSlot} options={[{ value: "all", label: "Mọi sàn" }, ...daySlots.map((x) => ({ value: x.slotId, label: x.name }))]} />
          </div>
          <div className="mats">
            {daySlots
              .filter((x) => slot === "all" || x.slotId === slot)
              .map((col) => {
                const items = col.queue.map((id, i) => ({ m: byId.get(id)!, i })).filter(({ m }) => m && show(m));
                const cur = col.queue.map((id) => byId.get(id)).find((m) => m?.status === "FIGHTING");
                return (
                  <Card key={col.slotId}>
                    <div className="mat-h">
                      <div className="row sb">
                        <span className="nm">{col.name}</span>
                        <span style={{ fontSize: 11.5, color: "var(--faint)", fontWeight: 700 }}>{items.length} trận</span>
                      </div>
                      <div className="meta">{cur ? <Badge tone="live">Đang đấu trận #{cur.bout}</Badge> : <span>Chưa có trận đang đấu</span>}</div>
                    </div>
                    {items.length === 0 && (
                      <div className="empty" style={{ padding: 20 }}>
                        Không có trận phù hợp.
                      </div>
                    )}
                    {items.map(({ m, i }) => {
                      const isMine = clb && [m.red.unitId, m.blue.unitId].includes(mine);
                      return (
                        <div
                          key={m.id}
                          className={cn("qi", m.status === "FIGHTING" && "live", m.status === "FINISHED" && "done")}
                          style={isMine ? { boxShadow: "inset 3px 0 0 var(--gold)" } : undefined}
                        >
                          <div className="tm">
                            {timeAt(col, i)}
                            <small>{m.bout ? `#${m.bout}` : "—"}</small>
                          </div>
                          <div className="pr">
                            <div className="c">
                              {m.roundLabel} · {m.categoryName}
                            </div>
                            {(["red", "blue"] as const).map((k) => (
                              <div key={k} className={cn("p", m[k].state)}>
                                <i className={`dot ${k === "red" ? "r" : "b"}`} />
                                {m[k].name}{" "}
                                <span style={{ color: "var(--muted)", fontSize: 11 }}>
                                  {m[k].year} · {m[k].unit}
                                </span>
                              </div>
                            ))}
                            {m.status === "FINISHED" && (
                              <div style={{ fontSize: 11, color: "var(--green)", fontWeight: 700 }}>
                                {m.winCorner === "RED" ? "Đỏ" : "Xanh"} thắng · {m.resultText}
                              </div>
                            )}
                          </div>
                          <Badge tone={MATCH_STATUS[m.status].tone}>{MATCH_STATUS[m.status].label}</Badge>
                        </div>
                      );
                    })}
                  </Card>
                );
              })}
          </div>
        </>
      )}
    </>
  );
}
