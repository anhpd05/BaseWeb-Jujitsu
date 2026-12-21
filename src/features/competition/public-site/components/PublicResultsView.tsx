"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { PublicMedalist } from "@/api/competition/public";
import { Badge, Button, Card, CardHeader, EmptyState, ErrorState, LoadingState, Table, Tabs, Tag } from "@/components/ui";
import { cn } from "@/lib/cn";
import { usePublicResults, usePublicTick, useResolvedPublicEvent } from "../hooks";
import { ScrollToTopButton } from "./ScrollToTopButton";
import { PUBLIC_PAGES, PublicEventNotice, PublicHero, PublicMedal, PublicPage, withEvent } from "./PublicFrame";

type Tab = "cat" | "unit";
const PODIUM = [
  { rank: 1, cls: "is-gold", name: "vàng" },
  { rank: 2, cls: "is-silver", name: "bạc" },
  { rank: 3, cls: "is-bronze", name: "đồng" },
] as const;
const MEDAL_COLS = [
  { rank: 1, label: "Vàng", key: "gold" },
  { rank: 2, label: "Bạc", key: "silver" },
  { rank: 3, label: "Đồng", key: "bronze" },
] as const;

// Kết quả và tổng sắp huy chương của giải đang chọn; mặc định lấy giải công khai đầu tiên.
export function PublicResultsView() {
  const eventId = useSearchParams().get("eventId");
  const tick = usePublicTick();
  const resolved = useResolvedPublicEvent(eventId);
  const { event } = resolved;
  const resultsQuery = usePublicResults(event ? event.id : null);
  const r = resultsQuery.data;
  const [tab, setTab] = useState<Tab>("cat");
  // Dòng tin đổi mỗi 4 giây; dừng khi người xem bấm "Dừng chạy tin" hoặc rê chuột / focus vào dòng tin (WCAG 2.2.2).
  const [held, setHeld] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!held && !hovering && tick > 0 && tick % 4 === 0) setShown((i) => i + 1);
  }, [tick, held, hovering]);

  const headline = r?.headlines.length ? r.headlines[shown % r.headlines.length] : "";
  const status = !r ? undefined : r.categoryCount > 0 && r.finished === r.categoryCount ? (
    <Badge tone="ok">Đã có đủ kết quả</Badge>
  ) : r.finished > 0 ? (
    <Badge tone="live">Đang cập nhật kết quả</Badge>
  ) : (
    <Badge tone="outline">Chưa có kết quả</Badge>
  );

  return (
    <PublicPage page="kq" eventId={eventId}>
      {event ? (
        <>
          <PublicHero
            title={PUBLIC_PAGES.kq.label}
            event={event}
            tick={tick}
            status={status}
            stats={r ? [["Huy chương đã trao", r.medalCount], ["Nội dung hoàn thành", `${r.finished} / ${r.categoryCount}`], ["Đơn vị dẫn đầu", r.tally[0]?.shortName ?? "—"]] : undefined}
          />
          {headline && (
            <div
              className="pb-news"
              onMouseEnter={() => setHovering(true)}
              onMouseLeave={() => setHovering(false)}
              onFocus={() => setHovering(true)}
              onBlur={() => setHovering(false)}
            >
              <div className="pub-wrap">
                <span className="pb-news-k">Vừa có kết quả</span>
                <b>{headline}</b>
                {r && r.headlines.length > 1 && (
                  <button type="button" className="link pb-news-ctl" aria-pressed={held} onClick={() => setHeld((h) => !h)}>
                    {held ? "Tiếp tục chạy tin" : "Dừng chạy tin"}
                  </button>
                )}
              </div>
            </div>
          )}
          <div className="pub-wrap stack pb-body">
            {!r &&
              (resultsQuery.isError ? (
                <ErrorState what="kết quả" onRetry={() => void resultsQuery.refetch()} />
              ) : (
                <Card>
                  <LoadingState label="Đang tải kết quả…" />
                </Card>
              ))}
            {r && r.medalCount === 0 && (
              <Card>
                <EmptyState title="Chưa có huy chương nào được trao">
                  Kết quả hiện ở đây ngay khi nội dung đầu tiên kết thúc.
                  <div className="pb-acts">
                    <Button variant="primary" href={withEvent(PUBLIC_PAGES.lich.path, event.id)}>
                      Xem lịch thi đấu
                    </Button>
                  </div>
                </EmptyState>
              </Card>
            )}
            {r && r.medalCount > 0 && (
              <>
                <Tabs<Tab>
                  value={tab}
                  onChange={setTab}
                  items={[
                    { value: "cat", label: "Theo nội dung" },
                    { value: "unit", label: "Tổng sắp huy chương" },
                  ]}
                />
                {tab === "cat" &&
                  r.groups.map((g) => (
                    <section key={g.title} className="pb-group">
                      <h2>{g.title}</h2>
                      <div className="pb-kq-grid">
                        {g.categories.map((c) => {
                          const lists: Record<(typeof PODIUM)[number]["rank"], PublicMedalist[]> = { 1: c.gold, 2: c.silver, 3: c.bronze };
                          return (
                            <Card key={c.categoryId} className="pb-kq">
                              <CardHeader level="h3" title={c.name} actions={c.kg ? <Tag>{`${c.kg}kg`}</Tag> : undefined} />
                              {c.unsupported && <p className="fhelp">Nội dung đồng đội chưa có bảng huy chương.</p>}
                              {!c.hasResult && !c.unsupported && <p className="fhelp">Chưa có kết quả</p>}
                              {c.hasResult && (
                                <ol className="pb-podium">
                                  {PODIUM.flatMap((p) =>
                                    lists[p.rank].map((a) => (
                                      <li key={`${p.rank}-${a.name}`} className={cn("pb-medalist", p.cls)}>
                                        <PublicMedal rank={p.rank} width={34} />
                                        <div>
                                          <b>
                                            <span className="sr-only">{`Huy chương ${p.name}: `}</span>
                                            {a.name}
                                          </b>
                                          <span>{a.unit}</span>
                                        </div>
                                      </li>
                                    )),
                                  )}
                                </ol>
                              )}
                            </Card>
                          );
                        })}
                      </div>
                    </section>
                  ))}
                {tab === "unit" && (
                  <Card>
                    <Table className="pb-tbl" minWidth={520}>
                      <thead>
                        <tr>
                          <th>Hạng</th>
                          <th>Đơn vị</th>
                          {MEDAL_COLS.map((c) => (
                            <th key={c.key} className="r">
                              <span className="pb-th-medal">
                                <PublicMedal rank={c.rank} width={22} />
                                {c.label}
                              </span>
                            </th>
                          ))}
                          <th className="r">Tổng</th>
                        </tr>
                      </thead>
                      <tbody>
                        {r.tally.map((t) => (
                          <tr key={t.shortName}>
                            <td className="num">{t.rank}</td>
                            <td>
                              <div className="pb-unit">
                                <span className="pb-sw" style={{ background: t.color }} />
                                <div>
                                  <div className="pb-corner-n">{t.name}</div>
                                  <div className="pb-corner-m">{t.shortName}</div>
                                </div>
                              </div>
                            </td>
                            {MEDAL_COLS.map((c) => (
                              <td key={c.key} className="num r">
                                {t[c.key]}
                              </td>
                            ))}
                            <td className="num r">{t.total}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </Card>
                )}
              </>
            )}
          </div>
        </>
      ) : (
        <PublicEventNotice page="kq" state={resolved} />
      )}
      <ScrollToTopButton />
    </PublicPage>
  );
}
