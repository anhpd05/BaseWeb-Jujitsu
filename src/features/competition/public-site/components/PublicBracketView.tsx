"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Button, Card, CardHeader, EmptyState, ErrorState, FilterBar, FilterItem, LoadingState, Select, Table } from "@/components/ui";
import { KnockoutTree, RoundRobinRounds } from "@/features/competition/brackets";
import { usePublicBracket, usePublicCategories, usePublicTick, useResolvedPublicEvent } from "../hooks";
import { ScrollToTopButton } from "./ScrollToTopButton";
import { PUBLIC_PAGES, PublicEventNotice, PublicHero, PublicMedal, PublicPage, withEvent } from "./PublicFrame";

// Bảng đấu đã công bố của giải đang chọn; mặc định lấy giải công khai đầu tiên.
export function PublicBracketView() {
  const router = useRouter();
  const params = useSearchParams();
  const eventId = params.get("eventId");
  const tick = usePublicTick();
  const resolved = useResolvedPublicEvent(eventId);
  const { event } = resolved;
  const catsQuery = usePublicCategories(event ? event.id : "");
  const published = (catsQuery.data ?? []).filter((c) => c.bracket === "published");
  const cat = published.find((c) => c.id === params.get("cat")) ?? published[0];
  const bracketQuery = usePublicBracket(cat?.id ?? "");
  const b = bracketQuery.data;

  return (
    <PublicPage page="bd" eventId={eventId}>
      {event ? (
        <>
          <PublicHero title={PUBLIC_PAGES.bd.label} event={event} tick={tick} />
          <div className="pub-wrap stack pb-body">
            {!catsQuery.data ? (
              catsQuery.isError ? (
                <ErrorState what="danh sách bảng đấu" onRetry={() => void catsQuery.refetch()} />
              ) : (
                <Card>
                  <LoadingState label="Đang tải bảng đấu…" />
                </Card>
              )
            ) : !cat ? (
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
                {!b && (bracketQuery.isError ? (
                  <ErrorState what="bảng đấu" onRetry={() => void bracketQuery.refetch()} />
                ) : (
                  <Card>
                    {bracketQuery.isPending ? (
                      <LoadingState label="Đang tải bảng đấu…" />
                    ) : (
                      <EmptyState title="Chưa có bảng đấu công khai">
                        Bảng đấu hiện ở đây khi Ban tổ chức công bố sơ đồ.
                      </EmptyState>
                    )}
                  </Card>
                ))}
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
      <ScrollToTopButton />
    </PublicPage>
  );
}
