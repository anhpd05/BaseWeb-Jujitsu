"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Badge, Button, Card, CardHeader, EmptyState, ErrorState, FilterBar, FilterItem, LoadingState, PageHeader, Select, SignatureBand, Table, Tabs } from "@/components/ui";
import { useToast } from "@/store/toast";
import { MedalAdjustDialog } from "@/features/competition/brackets";
import { useCategories, useDisciplines } from "@/features/competition/categories";
import { EventBoundary, EventStatusBadge, useCurrentEvent } from "@/features/competition/events";
import { genderLabel } from "@/lib/format";
import { getResults } from "@/api/competition/results";
import { MedalIcon } from "./MedalIcon";

type Tab = "podium" | "detail" | "overall";

const NO_FILTER = { disc: "all", g: "all", age: "all" };

/** Kết quả giải: bục trao huy chương, bảng chi tiết từng nội dung và tổng sắp theo đơn vị. */
export function ResultsView() {
  const toast = useToast();
  const ev = useCurrentEvent();
  const { event, eventId } = ev;
  const resultsQ = useQuery({ queryKey: ["results", eventId], queryFn: () => getResults(eventId), enabled: !!eventId });
  const discsQ = useDisciplines();
  const catsQ = useCategories(eventId);
  const [tab, setTab] = useState<Tab>("podium");
  const [f, setF] = useState(NO_FILTER);
  const [medalFor, setMedalFor] = useState<string | null>(null);

  const r = resultsQ.data;
  const discs = discsQ.data ?? [];
  const cats = catsQ.data ?? [];
  const failed = resultsQ.isError;
  if (!event || ev.isError || failed || !r) {
    return (
      <>
        <PageHeader eyebrow="Vận hành thi đấu" title="Kết quả" subtitle={event?.name} />
        <EventBoundary ev={ev}>
          {failed ? (
            <ErrorState what="kết quả giải" onRetry={() => resultsQ.refetch()} />
          ) : (
            <Card><LoadingState /></Card>
          )}
        </EventBoundary>
      </>
    );
  }

  const podiums = r.podiums.filter((p) => (f.disc === "all" || String(p.disciplineId) === f.disc) && (f.g === "all" || String(p.gender) === f.g) && (f.age === "all" || p.ageGroup === f.age));
  const tally = r.tally.map((t, i) => ({ ...t, rank: i + 1 }));
  const sum = (k: "gold" | "silver" | "bronze") => r.tally.reduce((n, t) => n + t[k], 0);
  const meta = (p: (typeof podiums)[number]) => `${p.disciplineName} · ${genderLabel(p.gender)} · ${p.ageGroup}`;
  const filtered = f.disc !== "all" || f.g !== "all" || f.age !== "all";
  const filterText = [
    f.disc !== "all" && `Loại hình: ${discs.find((d) => String(d.id) === f.disc)?.name ?? f.disc}`,
    f.g !== "all" && genderLabel(f.g === "M" ? "M" : f.g === "F" ? "F" : null),
    f.age !== "all" && f.age,
  ]
    .filter(Boolean)
    .join(" · ");
  const noPodiums = podiums.length === 0 && (tab === "podium" || r.unsupported.length === 0);

  return (
    <>
      <PageHeader
        eyebrow="Vận hành thi đấu"
        title="Kết quả"
        subtitle={event.name}
        actions={
          <>
            <EventStatusBadge status={event.status} />
            <Button variant="ghost" icon="monitor" href={`/ket-qua?eventId=${eventId}`}>
              Trang kết quả công khai
            </Button>
            <Button variant="ghost" icon="refresh" onClick={async () => {
              const result = await resultsQ.refetch();
              if (!result.isError) toast("Đã làm mới kết quả.");
            }}>
              Làm mới
            </Button>
          </>
        }
      />
      <SignatureBand
        kind="podium"
        stats={[
          ["Nội dung có kết quả", `${r.podiums.length}/${r.categoryCount}`, "ink"],
          ["Huy chương vàng", sum("gold"), "gold"],
          ["Huy chương bạc", sum("silver"), "ink"],
          ["Huy chương đồng", sum("bronze"), "ink"],
        ]}
      />
      {r.walkovers.length > 0 && (
        <Alert tone="warn">
          <b>Kiểm tra huy chương ở các nội dung có trận xử thắng do bỏ cuộc hoặc rớt cân.</b>
          <div className="row rs-wo">
            {r.walkovers.map((w) => (
              <Button key={w.categoryId} variant="ghost" size="sm" icon="medal" onClick={() => setMedalFor(w.categoryId)}>
                {w.category} · {w.count} trận xử thắng
              </Button>
            ))}
          </div>
        </Alert>
      )}
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { value: "podium", label: "Bục trao giải", count: podiums.length },
          { value: "detail", label: "Chi tiết", count: r.podiums.length + r.unsupported.length },
          { value: "overall", label: "Bảng tổng sắp", count: tally.length },
        ]}
      />
      {tab !== "overall" && (
        <FilterBar>
          <FilterItem label="Loại hình">
            <Select aria-label="Loại hình" value={f.disc} onChange={(e) => setF({ ...f, disc: e.target.value })} options={[{ value: "all", label: "Mọi loại hình" }, ...discs.map((d) => ({ value: String(d.id), label: d.name }))]} />
          </FilterItem>
          <FilterItem label="Giới tính">
            <Select
              aria-label="Giới tính"
              value={f.g}
              onChange={(e) => setF({ ...f, g: e.target.value })}
              options={[
                { value: "all", label: "Mọi giới tính" },
                { value: "M", label: "Nam" },
                { value: "F", label: "Nữ" },
                { value: "null", label: "Hỗn hợp" },
              ]}
            />
          </FilterItem>
          <FilterItem label="Lứa tuổi">
            <Select aria-label="Lứa tuổi" value={f.age} onChange={(e) => setF({ ...f, age: e.target.value })} options={[{ value: "all", label: "Mọi lứa tuổi" }, ...[...new Set(cats.map((c) => c.ageGroup))].map((a) => ({ value: a, label: a }))]} />
          </FilterItem>
          {filtered && (
            <FilterItem width="auto">
              <Button variant="ghost" onClick={() => setF(NO_FILTER)}>
                Xóa bộ lọc
              </Button>
            </FilterItem>
          )}
        </FilterBar>
      )}

      {tab !== "overall" && noPodiums && (
        <Card>
          {r.podiums.length === 0 ? (
            <div className="rs-empty">
              <MedalIcon rank={1} side="back" width={96} />
              <EmptyState title="Chưa có kết quả">
                Kết quả hiện khi một nội dung đấu xong trận cuối.
                <Button variant="primary" href="/btc/matches">
                  Mở Trận đấu
                </Button>
              </EmptyState>
            </div>
          ) : (
            <EmptyState title="Không có nội dung phù hợp">
              {filterText}
              <Button variant="ghost" onClick={() => setF(NO_FILTER)}>
                Xóa bộ lọc
              </Button>
            </EmptyState>
          )}
        </Card>
      )}

      {tab === "podium" && podiums.length > 0 && (
        <div className="grid-cards rs-grid">
          {podiums.map((p) => (
            <Card key={p.categoryId} className="rs-card">
              <div>
                <h2 className="rs-card-t">{p.name}</h2>
                <div className="rs-card-m">
                  {meta(p)}
                  {p.roundRobin && " · vòng tròn"}
                </div>
              </div>
              <div className="rs-podium">
                <div className="p is-silver">
                  <MedalIcon rank={2} width={64} />
                  <div className="n">{p.silver.name}</div>
                  <div className="u">{p.silver.unit}</div>
                  <div className="blk">2</div>
                </div>
                <div className="p is-gold">
                  <MedalIcon rank={1} width={80} />
                  <div className="n">{p.gold.name}</div>
                  <div className="u">{p.gold.unit}</div>
                  <div className="blk">1</div>
                </div>
                <div className="p is-bronze">
                  <MedalIcon rank={3} width={64} />
                  <div className="n">{p.bronze[0]?.name ?? "—"}</div>
                  <div className="u">{p.bronze[0]?.unit ?? ""}</div>
                  {p.bronze[1] && (
                    <>
                      <div className="n">{p.bronze[1].name}</div>
                      <div className="u">{p.bronze[1].unit}</div>
                    </>
                  )}
                  <div className="blk">3</div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "detail" && !noPodiums && (
        <Card>
          <CardHeader title="Kết quả theo nội dung" />
          <Table minWidth={520}>
              <thead>
                <tr>
                  <th>Nội dung</th>
                  <th>
                    <span className="rs-th">
                      <MedalIcon rank={1} width={28} />
                      Vàng
                    </span>
                  </th>
                  <th>
                    <span className="rs-th">
                      <MedalIcon rank={2} width={28} />
                      Bạc
                    </span>
                  </th>
                  <th>
                    <span className="rs-th">
                      <MedalIcon rank={3} width={28} />
                      Đồng
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {r.unsupported.map((u) => (
                  <tr key={u.name}>
                    <td>
                      <b>{u.name}</b>
                    </td>
                    <td colSpan={3}>
                      <Badge tone="outline">Chưa hỗ trợ</Badge>
                      <span className="rs-why">{u.why}</span>
                    </td>
                  </tr>
                ))}
                {podiums.map((p) => (
                  <tr key={p.categoryId}>
                    <td className="rs-cell">
                      <b>{p.name}</b>
                      <small>{meta(p)}</small>
                    </td>
                    <td className="rs-cell">
                      <b>{p.gold.name}</b>
                      <small>{p.gold.unit}</small>
                    </td>
                    <td className="rs-cell">
                      {p.silver.name}
                      <small>{p.silver.unit}</small>
                    </td>
                    <td className="rs-cell">
                      {p.bronze.length === 0
                        ? "—"
                        : p.bronze.map((b) => (
                            <div key={b.name}>
                              {b.name}
                              <small>{b.unit}</small>
                            </div>
                          ))}
                    </td>
                  </tr>
                ))}
              </tbody>
          </Table>
        </Card>
      )}

      {tab === "overall" &&
        (tally.length === 0 ? (
          <Card>
            <EmptyState title="Chưa có đơn vị nào có huy chương">
              Bảng tổng sắp hiện khi có nội dung đấu xong.
              <Button href="/btc/matches">Mở trận đấu</Button>
            </EmptyState>
          </Card>
        ) : (
          <Card>
            <CardHeader title="Bảng tổng sắp huy chương" />
            <Table minWidth={520}>
                <thead>
                  <tr>
                    <th className="rs-rk">Hạng</th>
                    <th>Đơn vị</th>
                    <th className="r">
                      <span className="rs-th">
                        <MedalIcon rank={1} width={28} />
                        Vàng
                      </span>
                    </th>
                    <th className="r">
                      <span className="rs-th">
                        <MedalIcon rank={2} width={28} />
                        Bạc
                      </span>
                    </th>
                    <th className="r">
                      <span className="rs-th">
                        <MedalIcon rank={3} width={28} />
                        Đồng
                      </span>
                    </th>
                    <th className="r">Tổng</th>
                  </tr>
                </thead>
                <tbody>
                  {tally.map((t) => (
                    <tr key={t.unitId}>
                      <td>
                        <span className="rs-rank">
                          <b className="num">{t.rank}</b>
                          {t.rank <= 3 && <MedalIcon rank={t.rank as 1 | 2 | 3} width={36} />}
                        </span>
                      </td>
                      <td>
                        <div className="rs-unit">
                          <span className="rs-sw" style={{ background: t.color }} />
                          <b>{t.name}</b>
                        </div>
                      </td>
                      <td className="r num">{t.gold}</td>
                      <td className="r num">{t.silver}</td>
                      <td className="r num">{t.bronze}</td>
                      <td className="r num c-muted">{t.total}</td>
                    </tr>
                  ))}
                </tbody>
            </Table>
          </Card>
        ))}
      {medalFor && <MedalAdjustDialog categoryId={medalFor} onClose={() => setMedalFor(null)} />}
    </>
  );
}
