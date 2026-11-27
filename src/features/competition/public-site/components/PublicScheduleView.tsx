"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Badge, Button, Card, EmptyState, FilterBar, FilterItem, SearchInput, Segmented, Select, Table, Tabs } from "@/components/ui";
import type { MatchDTO } from "@/api/competition/matches";
import { timeAt } from "@/features/competition/schedule";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, pad2 } from "@/lib/format";
import { usePublicCategories, usePublicMatches, usePublicSchedule, usePublicTick, useResolvedPublicEvent } from "../hooks";
import { PUBLIC_PAGES, PublicEventNotice, PublicHero, PublicLoadError, PublicNotice, PublicPage, PublicBar, withEvent } from "./PublicFrame";

type View = "mats" | "table" | "cards";
type Corner = "red" | "blue";

const STATUS = {
  FIGHTING: { label: "Đang thi đấu", tone: "live" },
  FINISHED: { label: "Đã xong", tone: "neutral" },
} as const;
const statusOf = (m: MatchDTO) => (m.status === "FIGHTING" || m.status === "FINISHED" ? STATUS[m.status] : ({ label: "Sắp tới", tone: "blue" } as const));
const stateCls = (m: MatchDTO) => (m.status === "FIGHTING" ? "is-live" : m.status === "FINISHED" ? "is-done" : "");
const boutNo = (m: MatchDTO) => (m.bout ? pad2(m.bout).padStart(3, "0") : null);
/** Score or special result of a finished match; "" while it is not finished. */
const resultOf = (m: MatchDTO) => {
  if (m.status !== "FINISHED") return "";
  if (m.resultType === "WALKOVER") return "WO";
  if (m.winCorner === "DRAW") return "Hòa";
  return `${m.scoreRed} – ${m.scoreBlue}`;
};
const wins = (m: MatchDTO, k: Corner) => m.winCorner === (k === "red" ? "RED" : "BLUE");

/** One corner of a match: colour bar, name, club and birth year. */
function CornerRow({ m, k }: { m: MatchDTO; k: Corner }) {
  const side = m[k];
  return (
    <div className={cn("pb-corner", k === "red" ? "is-red" : "is-blue")}>
      <span className="pb-corner-n">
        <span className="sr-only">{k === "red" ? "Góc đỏ: " : "Góc xanh: "}</span>
        {side.name}
      </span>
      <span className="pb-corner-m">{[side.unit, side.year].filter(Boolean).join(" · ")}</span>
      {wins(m, k) && <Badge tone="ok">Thắng</Badge>}
    </div>
  );
}

/** A match as a card: time and bout, status, round and category, both corners, result. `mat` is shown when the card is not already under a mat heading. */
function MatchCard({ m, time, mat }: { m: MatchDTO; time: string; mat?: string }) {
  const st = statusOf(m);
  const bout = boutNo(m);
  const result = resultOf(m);
  return (
    <article className={cn("pb-mc", stateCls(m))}>
      <div className="pb-mc-h">
        <b className="pb-mc-t">{time}</b>
        {bout && <span className="pb-mc-no">{`Trận ${bout}`}</span>}
        <Badge tone={st.tone}>{st.label}</Badge>
      </div>
      <p className="pb-mc-meta">{[mat, m.roundLabel, m.categoryName].filter(Boolean).join(" · ")}</p>
      <CornerRow m={m} k="red" />
      <CornerRow m={m} k="blue" />
      {result && (
        <p className="pb-mc-res">
          <span>Kết quả</span>
          <b>{result}</b>
        </p>
      )}
    </article>
  );
}

/** /lich-thi-dau?eventId=… · public schedule of an event. Without an eventId it shows the first public event as demo data
 *  and says so; the banner stays until the schedule API runs on the real backend (user decision). */
export function PublicScheduleView() {
  const eventId = useSearchParams().get("eventId");
  const tick = usePublicTick();
  const resolved = useResolvedPublicEvent(eventId);
  const { event, isDefault: demo } = resolved;
  const eventKey = event?.id ?? "";
  const scheduleQuery = usePublicSchedule(eventKey);
  const s = scheduleQuery.data;
  const { data: matches = [] } = usePublicMatches(eventKey);
  const { data: cats = [] } = usePublicCategories(eventKey);
  const [day, setDay] = useState(1);
  const [slot, setSlot] = useState("all");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [view, setView] = useState<View>("mats");
  const [auto, setAuto] = useState(true);

  const published = !!event && (demo || !!event.schedulePublishedAt);
  const byId = new Map(matches.map((m) => [m.id, m]));
  const daySlots = s?.slots.filter((x) => x.day === day) ?? [];
  const query = q.trim().toLowerCase();
  const filtered = !!query || cat !== "all" || slot !== "all";
  const items =
    s && published
      ? daySlots
          .filter((x) => slot === "all" || x.slotId === slot)
          .flatMap((col) =>
            col.queue.flatMap((id, i) => {
              const m = byId.get(id);
              if (!m) return [];
              if ((query && !`${m.red.name} ${m.blue.name}`.toLowerCase().includes(query)) || (cat !== "all" && m.categoryId !== cat)) return [];
              return [{ m, col, time: timeAt(col, i) }];
            }),
          )
      : [];
  const all = s ? s.slots.flatMap((x) => x.queue.flatMap((id) => byId.get(id) ?? [])) : [];
  const liveAll = all.filter((m) => m.status === "FIGHTING").length;
  const doneAll = all.filter((m) => m.status === "FINISHED").length;
  const dayCount = (d: number) => s?.slots.filter((x) => x.day === d).reduce((n, x) => n + x.queue.length, 0) ?? 0;
  const otherDay = s?.days.find((d) => d.day !== day && dayCount(d.day) > 0);
  const resetFilters = () => {
    setQ("");
    setCat("all");
    setSlot("all");
  };

  // Scroll to the first live match when it first shows up or the filters change.
  useEffect(() => {
    if (auto) document.querySelector(".pub .pb-mc.is-live, .pub .pb-tbl tr.is-live")?.scrollIntoView({ block: "center" });
  }, [auto, day, slot, cat, view, published, matches.length]);

  const notice = <PublicEventNotice page="lich" state={resolved} />;
  return (
    <PublicPage>
      <PublicBar page="lich" />
      {demo && event && (
        <Alert tone="warn">
          <b>Đang hiển thị dữ liệu demo</b>
          {" vì link không có eventId — đây không phải lịch thật."}
        </Alert>
      )}
      {event ? (
        published ? (
          <>
            <PublicHero
              page="lich"
              event={event}
              tick={tick}
              status={event.schedulePublishedAt ? <Badge tone="teal">{`Lịch chốt ${formatDateTime(event.schedulePublishedAt)}`}</Badge> : undefined}
              stats={s ? [["Đang thi đấu", liveAll], ["Đã xong", doneAll], ["Tổng số trận", all.length]] : undefined}
            />
            <div className="pub-wrap stack pb-body">
              {scheduleQuery.isError && !s && <PublicLoadError onRetry={() => void scheduleQuery.refetch()} />}
              {s && (
                <>
                  <div className="pb-bar">
                    <Tabs
                      value={String(day)}
                      onChange={(v) => setDay(Number(v))}
                      items={s.days.map((d) => ({ value: String(d.day), label: `Ngày ${d.day} · ${formatDate(d.date).slice(0, 5)}`, count: dayCount(d.day) }))}
                    />
                    <div role="group" aria-label="Cách xem lịch" className="pb-view">
                      <Segmented<View>
                        value={view}
                        onChange={setView}
                        options={[
                          { value: "mats", label: "Theo sàn" },
                          { value: "table", label: "Bảng" },
                          { value: "cards", label: "Thẻ" },
                        ]}
                      />
                    </div>
                  </div>
                  <div className="chips" role="group" aria-label="Chọn sàn đấu">
                    <button type="button" className={cn("chip", slot === "all" && "on")} aria-pressed={slot === "all"} onClick={() => setSlot("all")}>
                      {`Mọi sàn · ${dayCount(day)}`}
                    </button>
                    {daySlots.map((x) => {
                      const cur = x.queue.map((id) => byId.get(id)).find((m) => m?.status === "FIGHTING");
                      return (
                        <button key={x.slotId} type="button" className={cn("chip", slot === x.slotId && "on")} aria-pressed={slot === x.slotId} onClick={() => setSlot(x.slotId)}>
                          {`${x.name}${cur?.bout ? ` · đang đấu trận ${cur.bout}` : ""} · ${x.queue.length}`}
                        </button>
                      );
                    })}
                  </div>
                  <FilterBar>
                    <FilterItem label="Tìm vận động viên" width="lg">
                      <SearchInput aria-label="Tìm vận động viên" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nhập tên vận động viên" />
                    </FilterItem>
                    <FilterItem label="Nội dung">
                      <Select
                        aria-label="Lọc theo nội dung"
                        value={cat}
                        onChange={(e) => setCat(e.target.value)}
                        options={[{ value: "all", label: "Mọi nội dung" }, ...cats.filter((c) => c.bracket === "published").map((c) => ({ value: c.id, label: c.name }))]}
                      />
                    </FilterItem>
                    {filtered && (
                      <FilterItem width="auto">
                        <Button variant="ghost" onClick={resetFilters}>
                          Xóa bộ lọc
                        </Button>
                      </FilterItem>
                    )}
                    {liveAll > 0 && (
                      <FilterItem width="auto">
                        <button type="button" className={cn("chip", auto && "on")} aria-pressed={auto} onClick={() => setAuto(!auto)}>
                          Tự cuộn tới trận đang đấu
                        </button>
                      </FilterItem>
                    )}
                  </FilterBar>
                  {items.length === 0 && (
                    <Card>
                      {filtered ? (
                        <EmptyState title="Không có trận phù hợp">
                          {query ? `Không có trận nào của “${q.trim()}” trong bộ lọc này.` : "Không có trận nào khớp bộ lọc đang chọn."}
                          <div className="pb-acts">
                            <Button variant="primary" onClick={resetFilters}>
                              Xóa bộ lọc
                            </Button>
                          </div>
                        </EmptyState>
                      ) : (
                        <EmptyState title={`Ngày ${day} chưa có trận`}>
                          Ban tổ chức chưa xếp trận nào vào ngày này.
                          <div className="pb-acts">
                            {otherDay ? (
                              <Button variant="primary" onClick={() => setDay(otherDay.day)}>
                                {`Xem ngày ${otherDay.day}`}
                              </Button>
                            ) : (
                              <Button variant="primary" href={withEvent(PUBLIC_PAGES.bd.path, event.id)}>
                                Xem bảng đấu
                              </Button>
                            )}
                          </div>
                        </EmptyState>
                      )}
                    </Card>
                  )}
                  {view === "mats" && items.length > 0 && (
                    <div className="matcols">
                      {daySlots
                        .filter((col) => items.some((x) => x.col.slotId === col.slotId))
                        .map((col) => {
                          const its = items.filter((x) => x.col.slotId === col.slotId);
                          return (
                            <section key={col.slotId} className="matcol" aria-label={col.name}>
                              <div className="matcol-h">
                                <h2>{col.name}</h2>
                                <span>{`${its[0]?.time} → ${its[its.length - 1]?.time}`}</span>
                              </div>
                              {its.map(({ m, time }) => (
                                <MatchCard key={m.id} m={m} time={time} />
                              ))}
                            </section>
                          );
                        })}
                    </div>
                  )}
                  {view === "table" && items.length > 0 && (
                    <Card>
                      <Table className="pb-tbl" minWidth={900}>
                        <thead>
                          <tr>
                            <th className="r">Giờ</th>
                            <th>Trận</th>
                            <th>Sàn</th>
                            <th>Nội dung</th>
                            <th className="is-red">Góc đỏ</th>
                            <th className="is-blue">Góc xanh</th>
                            <th>Trạng thái</th>
                          </tr>
                        </thead>
                        <tbody>
                          {items.map(({ m, col, time }) => {
                            const st = statusOf(m);
                            const result = resultOf(m);
                            return (
                              <tr key={m.id} className={stateCls(m)}>
                                <td className="num r">{time}</td>
                                <td className="nw">{boutNo(m) ?? "—"}</td>
                                <td className="nw">{col.name}</td>
                                <td>
                                  <div className="pb-corner-n">{m.categoryName}</div>
                                  <div className="pb-corner-m">{m.roundLabel}</div>
                                </td>
                                {(["red", "blue"] as const).map((k) => (
                                  <td key={k}>
                                    <div className="pb-corner-n">{m[k].name}</div>
                                    <div className="pb-corner-m">{[m[k].unit, m[k].year].filter(Boolean).join(" · ")}</div>
                                    {wins(m, k) && <Badge tone="ok">Thắng</Badge>}
                                  </td>
                                ))}
                                <td>
                                  <Badge tone={st.tone}>{st.label}</Badge>
                                  {result && <div className="pb-corner-m">{`Kết quả ${result}`}</div>}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </Table>
                    </Card>
                  )}
                  {view === "cards" && items.length > 0 && (
                    <div className="pb-cards">
                      {items.map(({ m, col, time }) => (
                        <MatchCard key={m.id} m={m} time={time} mat={col.name} />
                      ))}
                    </div>
                  )}
                  <p className="fhelp pb-foot">Giờ thi đấu là giờ dự kiến, có thể thay đổi theo tiến độ. Theo dõi thông báo của Ban tổ chức.</p>
                </>
              )}
            </div>
          </>
        ) : (
          <PublicNotice
            page="lich"
            event={event}
            title="Lịch chưa công bố"
            actions={
              <Button variant="primary" href={withEvent(PUBLIC_PAGES.bd.path, event.id)}>
                Xem bảng đấu
              </Button>
            }
          >
            Ban tổ chức sẽ đăng lịch thi đấu của giải này ngay khi chốt xong.
          </PublicNotice>
        )
      ) : (
        notice
      )}
    </PublicPage>
  );
}
