"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardHeader, EmptyState, Select, Table } from "@/components/ui";
import { KnockoutTree, RoundRobinRounds } from "@/features/competition/brackets";
import { usePublicBracket, usePublicCategories, usePublicTick, useResolvedPublicEvent } from "../hooks";
import { PublicBar, PublicNotice, PublicPage, SyncBox } from "./PublicFrame";

/** /bang-dau?eventId=…&cat=… · published brackets of an event, read-only. Drafts never show here. Without an eventId it shows the first public event. */
export function PublicBracketView() {
  const router = useRouter();
  const params = useSearchParams();
  const eventId = params.get("eventId");
  const tick = usePublicTick();
  const { event, notFound, noEvent } = useResolvedPublicEvent(eventId);
  const { data: cats = [] } = usePublicCategories(event ? event.id : "");
  const published = cats.filter((c) => c.bracket === "published");
  const cat = published.find((c) => c.id === params.get("cat")) ?? published[0];
  const { data: b } = usePublicBracket(cat?.id ?? "");

  return (
    <PublicPage>
      <PublicBar page="bd" />
      {noEvent && (
        <PublicNotice heading="Bảng đấu" title="Chưa có giải công khai">
          Bảng đấu sẽ hiện ở đây khi Ban tổ chức mở một giải cho khán giả.
        </PublicNotice>
      )}
      {notFound && (
        <PublicNotice heading="Bảng đấu" title="Không tìm thấy giải">
          Đường dẫn này trỏ tới một giải không tồn tại hoặc không công khai.
        </PublicNotice>
      )}
      {event && (
        <>
          <div className="pub-hero">
            <div className="pub-wrap">
              <div className="row sb">
                <h1 className="h1" style={{ color: "var(--ink)", fontSize: 58 }}>
                  {event.name}
                </h1>
                <SyncBox tick={tick} />
              </div>
            </div>
          </div>
          <div className="pub-wrap stack">
            {!cat ? (
              <Card>
                <EmptyState title="Chưa có bảng đấu công khai">Bảng đấu hiện ở đây khi Ban tổ chức công bố sơ đồ.</EmptyState>
              </Card>
            ) : (
              <>
                <div className="row" style={{ gap: 10 }}>
                  <span className="lbl">Nội dung</span>
                  <div style={{ minWidth: "min(380px,100%)" }}>
                    <Select
                      value={cat.id}
                      onChange={(e) => router.push(`/bang-dau?eventId=${event.id}&cat=${e.target.value}`)}
                      options={published.map((c) => ({
                        value: c.id,
                        label: c.name,
                      }))}
                    />
                  </div>
                </div>
                {b && (
                  <>
                    <Card>
                      <CardHeader title={`${cat.name} · ${b.type === "KO" ? "Loại trực tiếp" : "Vòng tròn"} · ${b.participants.length} VĐV`} />
                      {b.type === "KO" ? <KnockoutTree bracket={b} /> : <RoundRobinRounds bracket={b} />}
                    </Card>
                    <Card>
                      <CardHeader title="Kết quả chung cuộc" />
                      {!b.standings ? (
                        <EmptyState title="Chờ kết quả">Chưa có kết quả chung cuộc cho nội dung này.</EmptyState>
                      ) : (
                        <Table>
                          <thead>
                            <tr>
                              <th>Hạng</th>
                              <th>Họ tên</th>
                              <th>Đơn vị</th>
                              <th>Huy chương</th>
                            </tr>
                          </thead>
                          <tbody>
                            {b.standings.map((s) => (
                              <tr key={s.entryId}>
                                <td className="num">{s.rank}</td>
                                <td style={{ fontWeight: 600 }}>{s.name}</td>
                                <td>{s.unit}</td>
                                <td>{s.medal}</td>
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
      )}
    </PublicPage>
  );
}
