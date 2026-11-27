"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Alert, Badge, Button, Card, EmptyState, SearchInput, Select } from "@/components/ui";
import type { MatchDTO } from "@/api/competition/matches";
import { timeAt } from "@/features/competition/schedule";
import { cn } from "@/lib/cn";
import { formatDate, formatDateTime, pad2 } from "@/lib/format";
import { usePublicCategories, usePublicMatches, usePublicSchedule, usePublicTick, useResolvedPublicEvent } from "../hooks";
import { PublicBar, PublicNotice, PublicPage, SyncBox } from "./PublicFrame";

const STATUS = {
  FIGHTING: { label: "Đang thi đấu", tone: "live" },
  FINISHED: { label: "Đã xong", tone: "neutral" },
} as const;
const statusOf = (m: MatchDTO) => (m.status === "FIGHTING" || m.status === "FINISHED" ? STATUS[m.status] : ({ label: "Sắp tới", tone: "blue" } as const));
const rowCls = (m: MatchDTO) => (m.status === "FIGHTING" ? "live" : m.status === "FINISHED" ? "done" : "");
const resultOf = (m: MatchDTO) => (m.status === "FINISHED" ? (m.resultType === "WALKOVER" ? "WO" : m.winCorner === "DRAW" ? "Hòa" : "") : "");
const boutNo = (m: MatchDTO) => (m.bout ? pad2(m.bout).padStart(3, "0") : "—");

/** /lich-thi-dau?eventId=… · public schedule. Without an eventId it shows demo data and says so. */
export function PublicScheduleView() {
  const eventId = useSearchParams().get("eventId");
  const tick = usePublicTick();
  const { event, isDefault: demo, notFound, noEvent } = useResolvedPublicEvent(eventId);
  const eventKey = event?.id ?? "";
  const { data: s } = usePublicSchedule(eventKey);
  const { data: matches = [] } = usePublicMatches(eventKey);
  const { data: cats = [] } = usePublicCategories(eventKey);
  const [day, setDay] = useState(1);
  const [slot, setSlot] = useState("all");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [view, setView] = useState<"mats" | "table" | "cards">("mats");
  const [auto, setAuto] = useState(true);

  const published = !!event && (demo || !!event.schedulePublishedAt);
  const byId = new Map(matches.map((m) => [m.id, m]));
  const daySlots = s?.slots.filter((x) => x.day === day) ?? [];
  const query = q.toLowerCase();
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
  const live = items.filter((x) => x.m.status === "FIGHTING").length;

  // Scroll to the first live match when it first shows up or the filters change.
  useEffect(() => {
    if (auto) document.querySelector(".pub .live")?.scrollIntoView({ block: "center" });
  }, [auto, day, slot, cat, view, published, matches.length]);

  const corner = (m: MatchDTO, k: "red" | "blue") => {
    const win = m.winCorner === (k === "red" ? "RED" : "BLUE") ? "Thắng" : "";
    return (
      <div className={cn("cnr", k, m[k].state)} style={k === "blue" ? { marginTop: 4 } : undefined}>
        <span className="bar" style={{ minHeight: 18 }} />
        <span className="n">{m[k].name}</span>
        {win && <span className="badge b-ok">{win}</span>}
      </div>
    );
  };

  return (
    <PublicPage>
      <PublicBar page="lich" />
      {demo && event && (
        <Alert tone="warn">
          <b>Đang hiển thị dữ liệu demo</b>
          {" vì link không có eventId — đây không phải lịch thật."}
        </Alert>
      )}
      {noEvent && (
        <PublicNotice heading="Lịch thi đấu" title="Chưa có giải công khai">
          Lịch thi đấu sẽ hiện ở đây khi Ban tổ chức mở một giải cho khán giả.
        </PublicNotice>
      )}
      {notFound && (
        <PublicNotice heading="Lịch thi đấu" title="Không tìm thấy giải">
          Link lịch thi đấu có eventId không tồn tại.
        </PublicNotice>
      )}
      {event && !published && (
        <PublicNotice heading={event.name} title="Lịch chưa công bố">
          {event.name} chưa chốt lịch. Khác với “chưa có trận” hay “mất kết nối”.
        </PublicNotice>
      )}
      {event && published && s && (
        <>
          <div className="pub-hero">
            <div className="pub-wrap">
              <div className="row sb">
                <div>
                  <span className="badge b-teal">Công khai</span>
                  <h1 className="h1" style={{ color: "var(--ink)", fontSize: 58 }}>
                    {event.name}
                  </h1>
                  <div style={{ color: "var(--faint)" }}>
                    {formatDate(event.startTime)}
                    {" · "}
                    {event.locationName}
                    {" · lịch chốt "}
                    {formatDateTime(event.schedulePublishedAt)}
                  </div>
                </div>
                <SyncBox tick={tick} />
              </div>
            </div>
          </div>
          <div className="pub-wrap stack">
            <div className="row sb">
              <div className="tabs" style={{ border: 0 }}>
                {s.days.map((d) => (
                  <button key={d.day} type="button" className={cn("tab", d.day === day && "on")} onClick={() => setDay(d.day)}>
                    {`Ngày ${d.day} · ${formatDate(d.date).slice(0, 5)}`}
                    <span className="n">{s.slots.filter((x) => x.day === d.day).reduce((n, x) => n + x.queue.length, 0)}</span>
                  </button>
                ))}
              </div>
              <div className="seg" style={{ minWidth: 220 }}>
                {(["mats", "table", "cards"] as const).map((k) => (
                  <button key={k} type="button" className={view === k ? "on" : ""} onClick={() => setView(k)}>
                    {k === "mats" ? "Theo sàn" : k === "table" ? "Bảng" : "Thẻ"}
                  </button>
                ))}
              </div>
            </div>
            <div className="chips">
              <button type="button" className={cn("chip", slot === "all" && "on")} onClick={() => setSlot("all")}>
                {`Mọi sàn · ${daySlots.reduce((n, x) => n + x.queue.length, 0)}`}
              </button>
              {daySlots.map((x) => {
                const cur = x.queue.map((id) => byId.get(id)).find((m) => m?.status === "FIGHTING");
                return (
                  <button key={x.slotId} type="button" className={cn("chip", slot === x.slotId && "on")} onClick={() => setSlot(x.slotId)}>
                    {`${x.name}${cur ? ` · live #${cur.bout}` : ""} · ${x.queue.length}`}
                  </button>
                );
              })}
            </div>
            <div className="row">
              <div style={{ width: "min(280px,100%)" }}>
                <SearchInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm VĐV" />
              </div>
              <div style={{ width: "min(260px,100%)" }}>
                <Select
                  value={cat}
                  onChange={(e) => setCat(e.target.value)}
                  options={[{ value: "all", label: "Mọi nội dung" }, ...cats.filter((c) => c.bracket === "published").map((c) => ({ value: c.id, label: c.name }))]}
                />
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQ("");
                  setCat("all");
                  setSlot("all");
                }}
              >
                Đặt lại
              </Button>
              <button type="button" className={cn("chip", auto && "on")} onClick={() => setAuto(!auto)}>
                Tự cuộn tới trận live
              </button>
              <Badge tone="live">{`${live} trận live`}</Badge>
            </div>
            {items.length === 0 && (
              <Card>
                <EmptyState title="Không có trận phù hợp">Đổi bộ lọc hoặc chọn ngày/sàn khác.</EmptyState>
              </Card>
            )}
            {view === "mats" && items.length > 0 && (
              <div className="matcols">
                {daySlots
                  .filter((col) => items.some((x) => x.col.slotId === col.slotId))
                  .map((col) => {
                    const its = items.filter((x) => x.col.slotId === col.slotId);
                    return (
                      <div key={col.slotId} className="matcol">
                        <div className="matcol-h">
                          <b>{col.name}</b>
                          <span>
                            {its[0]?.time} → {its[its.length - 1]?.time}
                          </span>
                        </div>
                        {its.map(({ m, time }) => {
                          const st = statusOf(m);
                          return (
                            <div key={m.id} className={cn("mc", rowCls(m))}>
                              <div className="row sb">
                                <b className="mc-t">{time}</b>
                                <span className="mc-n">
                                  #{boutNo(m)} · {m.status === "FINISHED" ? `${m.scoreRed}-${m.scoreBlue}` : st.label}
                                </span>
                              </div>
                              <small>
                                {m.roundLabel} · {m.categoryName}
                              </small>
                              <span className="mc-c r">{m.red.name}</span>
                              <span className="mc-c b">{m.blue.name}</span>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })}
              </div>
            )}
            {view === "table" && (
              <Card>
                <div className="tw">
                  <table className="tbl inv pubtbl" style={{ minWidth: 860 }}>
                    <thead>
                      <tr>
                        <th>Trận</th>
                        <th>Vòng</th>
                        <th>Nội dung</th>
                        <th>Họ tên</th>
                        <th>Năm sinh</th>
                        <th>Đơn vị</th>
                        <th>Giờ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map(({ m, col, time }) => {
                        const st = statusOf(m);
                        const res = resultOf(m);
                        return (
                          <tr key={m.id} className={rowCls(m)}>
                            <td rowSpan={1} className="num" style={{ fontSize: 20 }}>
                              {boutNo(m)}
                              <div>
                                <Badge tone={st.tone} style={{ fontFamily: "var(--f-body)" }}>
                                  {st.label}
                                </Badge>
                              </div>
                            </td>
                            <td style={{ fontSize: 12 }}>
                              {m.roundLabel}
                              <div style={{ color: "var(--muted)" }}>{col.name}</div>
                            </td>
                            <td style={{ fontSize: 12.5 }}>{m.categoryName}</td>
                            <td>
                              {corner(m, "red")}
                              {corner(m, "blue")}
                              {res && <Badge tone="ink">{res}</Badge>}
                            </td>
                            <td style={{ fontSize: 12.5 }}>
                              {m.red.year}
                              <div style={{ marginTop: 6 }}>{m.blue.year}</div>
                            </td>
                            <td style={{ fontSize: 12.5 }}>
                              {m.red.unit}
                              <div style={{ marginTop: 6 }}>{m.blue.unit}</div>
                            </td>
                            <td className="num">{time}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
            {view === "cards" && (
              <div
                className="grid-cards"
                style={{
                  gridTemplateColumns: "repeat(auto-fill,minmax(280px,1fr))",
                  gap: 10,
                }}
              >
                {items.map(({ m, col, time }) => {
                  const st = statusOf(m);
                  return (
                    <div key={m.id} className={cn("card pubcard", rowCls(m))}>
                      <div className="card-b stack" style={{ gap: 6 }}>
                        <div className="row sb">
                          <b className="num" style={{ fontSize: 22 }}>
                            {boutNo(m)}
                          </b>
                          <Badge tone={st.tone}>{st.label}</Badge>
                        </div>
                        <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
                          {time} · {col.name} · {m.roundLabel} · {m.categoryName}
                        </div>
                        {(["red", "blue"] as const).map((k) => (
                          <div key={k} className={cn("cnr", k)}>
                            <span className="bar" />
                            <div>
                              <div className="n">
                                {m[k].name} {m.winCorner === (k === "red" ? "RED" : "BLUE") && <span className="badge b-ok">Thắng</span>}
                              </div>
                              <div className="m">
                                {m[k].year} · {m[k].unit}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="fhelp" style={{ textAlign: "center", padding: "14px 0 30px" }}>
              Giờ thi đấu là giờ dự kiến, có thể thay đổi theo tiến độ. Theo dõi thông báo của Ban tổ chức.
            </div>
          </div>
        </>
      )}
    </PublicPage>
  );
}
