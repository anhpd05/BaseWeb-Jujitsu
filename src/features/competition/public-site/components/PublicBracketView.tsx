"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button, Card, CardHeader, EmptyState, FilterBar, FilterItem, Select, Table } from "@/components/ui";
import { KnockoutTree, RoundRobinRounds } from "@/features/competition/brackets";
import { usePublicBracket, usePublicCategories, usePublicTick, useResolvedPublicEvent } from "../hooks";
import { PUBLIC_PAGES, PublicBar, PublicEventNotice, PublicHero, PublicLoadError, PublicMedal, PublicPage, withEvent } from "./PublicFrame";

/** /bang-dau?eventId=…&cat=… · published brackets of an event, read-only. Drafts never show here. Without an eventId it shows the first public event. */
export function PublicBracketView() {
  const router = useRouter();
  const params = useSearchParams();
  const eventId = params.get("eventId");
  const tick = usePublicTick();
  const resolved = useResolvedPublicEvent(eventId);
  const { event } = resolved;
  const { data: cats = [] } = usePublicCategories(event ? event.id : "");
  const published = cats.filter((c) => c.bracket === "published");
  const cat = published.find((c) => c.id === params.get("cat")) ?? published[0];
  const bracketQuery = usePublicBracket(cat?.id ?? "");
  const b = bracketQuery.data;

  return (
    <PublicPage>
      <PublicBar page="bd" />
      {event ? (
        <>
          <PublicHero page="bd" event={event} tick={tick} />
          <div className="pub-wrap stack pb-body">
            {!cat ? (
              <Card>
                <EmptyState title="Chưa có bảng đấu công khai">
                  Bảng đấu hiện ở đây khi Ban tổ chức công bố sơ đồ.
                  <div className="pb-acts">
                    <Button variant="primary" href={withEvent(PUBLIC_PAGES.lich.path, event.id)}>
                      Xem lịch thi đấu
                    </Button>
                  </div>
                </EmptyState>
              </Card>
            ) : (
              <>
                <FilterBar>
                  <FilterItem label="Nội dung" width="lg">
                    <Select
                      aria-label="Chọn nội dung thi đấu"
                      value={cat.id}
                      onChange={(e) => router.push(`${withEvent(PUBLIC_PAGES.bd.path, event.id)}&cat=${e.target.value}`)}
                      options={published.map((c) => ({ value: c.id, label: c.name }))}
                    />
                  </FilterItem>
                </FilterBar>
                {bracketQuery.isError && !b && <PublicLoadError onRetry={() => void bracketQuery.refetch()} />}
                {b && (
                  <>
                    <Card>
                      <CardHeader title={cat.name} count={`${b.type === "KO" ? "Loại trực tiếp" : "Vòng tròn"} · ${b.participants.length} vận động viên`} />
                      {b.type === "KO" ? <KnockoutTree bracket={b} /> : <RoundRobinRounds bracket={b} />}
                    </Card>
                    <Card>
                      <CardHeader title="Kết quả chung cuộc" />
                      {!b.standings ? (
                        <EmptyState title="Chờ kết quả">Nội dung này chưa thi đấu xong.</EmptyState>
                      ) : (
                        <Table className="pb-tbl" minWidth={560}>
                          <thead>
                            <tr>
                              <th>Hạng</th>
                              <th>Huy chương</th>
                              <th>Họ tên</th>
                              <th>Đơn vị</th>
                            </tr>
                          </thead>
                          <tbody>
                            {b.standings.map((s) => (
                              <tr key={s.entryId}>
                                <td className="num">{s.rank}</td>
                                <td>
                                  <span className="pb-rank-medal">
                                    <PublicMedal rank={s.rank} width={30} />
                                    {s.medal}
                                  </span>
                                </td>
                                <td>
                                  <b>{s.name}</b>
                                </td>
                                <td>{s.unit}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      )}
                    </Card>
                  </>
                )}
              </>
            )}
          </div>
        </>
      ) : (
        <PublicEventNotice page="bd" state={resolved} />
      )}
    </PublicPage>
  );
}
