"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardHeader, EmptyState, Select, Table } from "@/components/ui";
import { KnockoutTree, RoundRobinRounds } from "@/features/competition/brackets";
import { usePublicBracket, usePublicCategories, usePublicEvent, usePublicTick } from "../hooks";
import { PublicBar, PublicPage, SyncBox } from "./PublicFrame";

/** /bang-dau?eventId=…&cat=… · published brackets of an event, read-only. Drafts never show here. */
export function PublicBracketView() {
  const router = useRouter();
  const params = useSearchParams();
  const eventId = params.get("eventId");
  const tick = usePublicTick();
  const { data: event } = usePublicEvent(eventId);
  const { data: cats = [] } = usePublicCategories(event ? event.id : "");
  const published = cats.filter((c) => c.bracket === "published");
  const cat = published.find((c) => c.id === params.get("cat")) ?? published[0];
  const { data: b } = usePublicBracket(cat?.id ?? "");

  return (
    <PublicPage>
      <PublicBar page="bd" />
      {!eventId && (
        <div className="pub-wrap">
          <Card>
            <EmptyState title="Cần chọn giải">Link bảng đấu phải có eventId.</EmptyState>
          </Card>
        </div>
      )}
      {eventId && event === null && (
        <div className="pub-wrap">
          <Card>
            <EmptyState title="Không tìm thấy giải">Link bảng đấu có eventId không tồn tại hoặc giải không công khai.</EmptyState>
          </Card>
        </div>
      )}
      {event && (
        <>
          <div className="pub-hero">
            <div className="pub-wrap">
              <div className="row sb">
                <h1 className="h1" style={{ color: "var(--paper)", fontSize: 44 }}>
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
