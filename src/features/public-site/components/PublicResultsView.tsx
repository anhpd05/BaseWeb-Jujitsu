"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Badge, Card, EmptyState, Tabs } from "@/components/ui";
import { usePublicEvent, usePublicResults, usePublicTick } from "../hooks";
import { PublicBar, PublicPage, SyncBox } from "./PublicFrame";

/** /ket-qua?eventId=… · public medal results by category and by club. Unlike the schedule, there is no demo fallback. */
export function PublicResultsView() {
  const eventId = useSearchParams().get("eventId");
  const tick = usePublicTick();
  const { data: event } = usePublicEvent(eventId);
  const { data: r } = usePublicResults(event ? event.id : null);
  const [tab, setTab] = useState<"cat" | "unit">("cat");

  const headline = r?.headlines.length ? r.headlines[Math.floor(tick / 4) % r.headlines.length] : "";

  return (
    <PublicPage>
      <PublicBar page="kq" />
      {!eventId && (
        <div className="pub-wrap">
          <Card>
            <EmptyState title="Cần chọn giải">Link kết quả phải có eventId. Khác với trang lịch, trang kết quả không dùng dữ liệu demo.</EmptyState>
          </Card>
        </div>
      )}
      {eventId && event === null && (
        <div className="pub-wrap">
          <Card>
            <EmptyState title="Không tìm thấy giải">Link kết quả có eventId không tồn tại.</EmptyState>
          </Card>
        </div>
      )}
      {event && r && (
        <>
          <div className="pub-hero">
            <div className="pub-wrap">
              <div className="row sb">
                <div>
                  {r.finished ? <Badge tone="live">Đang cập nhật kết quả</Badge> : <Badge tone="outline">Chưa có kết quả</Badge>}
                  <h1 className="h1" style={{ color: "var(--paper)", fontSize: 44 }}>
                    {event.name}
                  </h1>
                </div>
                <SyncBox tick={tick} />
              </div>
              <div className="kq-sum">
                {(
                  [
                    ["Huy chương đã trao", r.medalCount],
                    ["Nội dung hoàn thành", `${r.finished} / ${r.categoryCount}`],
                    ["Đơn vị dẫn đầu", r.tally[0]?.shortName ?? "—"],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <b>{value}</b>
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {headline && (
            <div className="ticker">
              <Badge tone="live">Mới</Badge>
              <b>{headline}</b>
            </div>
          )}
          <div className="pub-wrap stack">
            <Tabs<"cat" | "unit">
              value={tab}
              onChange={setTab}
              items={[
                { value: "cat", label: "Theo nội dung" },
                { value: "unit", label: "Tổng sắp CLB" },
              ]}
            />
            {r.medalCount === 0 && (
              <Card>
                <EmptyState title="Chưa có huy chương">Bảng trống không có nghĩa giải đã kết thúc.</EmptyState>
              </Card>
            )}
            {tab === "cat" &&
              r.groups.map((g) => (
                <div key={g.title} className="stack" style={{ gap: 8 }}>
                  <div className="h3" style={{ borderBottom: "2px solid var(--ink)", paddingBottom: 4 }}>
                    {g.title}
                  </div>
                  <div className="grid-cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 10 }}>
                    {g.categories.map((c) => (
                      <div key={c.categoryId} className={`card kqcard ${c.categoryId === "c6" && tick % 60 < 30 ? "hot" : ""}`}>
                        <div className="card-b stack" style={{ gap: 6 }}>
                          <div className="row sb">
                            <b>{c.name}</b>
                            <span className="tagk">{c.kg ? `${c.kg}kg` : "DUO"}</span>
                          </div>
                          {c.unsupported && <span className="badge b-line">Chưa hỗ trợ tính HC cho nội dung đội</span>}
                          {!c.hasResult && !c.unsupported && <span className="fhelp">Chưa có kết quả</span>}
                          {(
                            [
                              ["g", "1", c.gold],
                              ["s", "2", c.silver],
                              ["bz", "3", c.bronze],
                            ] as const
                          ).map(([cls, place, list]) =>
                            list.map((a) => (
                              <div key={`${place}-${a.name}`} className={`mrow ${cls}`}>
                                <i>{place}</i>
                                <b>{a.name}</b>
                                <span>{a.unit}</span>
                              </div>
                            )),
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            {tab === "unit" && (
              <Card>
                <div className="tw">
                  <table className="tbl inv">
                    <thead>
                      <tr>
                        <th>Hạng</th>
                        <th>Đơn vị</th>
                        <th className="c">Vàng</th>
                        <th className="c">Bạc</th>
                        <th className="c">Đồng</th>
                        <th className="c">Tổng</th>
                      </tr>
                    </thead>
                    <tbody>
                      {r.tally.map((t) => (
                        <tr key={t.shortName}>
                          <td className="num" style={{ fontSize: 24 }}>
                            {t.rank}
                          </td>
                          <td>
                            <div className="row" style={{ gap: 8 }}>
                              <span style={{ width: 12, height: 12, background: t.color, borderRadius: 2 }} />
                              <b>{t.name}</b>
                              <span className="tag">{t.shortName}</span>
                            </div>
                          </td>
                          <td className="c num">{t.gold}</td>
                          <td className="c num">{t.silver}</td>
                          <td className="c num">{t.bronze}</td>
                          <td className="c num">{t.total}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
            <div style={{ height: 30 }} />
          </div>
        </>
      )}
    </PublicPage>
  );
}
