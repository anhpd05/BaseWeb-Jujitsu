"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Button, Card, EmptyState, ErrorState, FilterBar, FilterItem, LoadingState, PageHeader, Select, SignatureBand, Tabs } from "@/components/ui";
import { useToast } from "@/store/toast";
import { MedalAdjustDialog } from "@/features/competition/brackets";
import { useCategories, useDisciplines } from "@/features/competition/categories";
import { EventBoundary, EventStatusBadge, useCurrentEvent } from "@/features/competition/events";
import { genderLabel } from "@/lib/format";
import { getResults } from "@/api/competition/results";
import { MedalIcon } from "./MedalIcon";
import { groupPodiums } from "../results-groups";
import { ResultsDetailTab } from "./ResultsDetailTab";
import { ResultsPodiumTab } from "./ResultsPodiumTab";
import { ResultsTallyTab } from "./ResultsTallyTab";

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
  const tally = r.tally;
  // Bộ lọc chỉ áp cho tab Chi tiết; tab Bục luôn hiện đủ nội dung.
  const groups = groupPodiums(tab === "detail" ? podiums : r.podiums);
  const woByCat = new Map(r.walkovers.map((w) => [w.categoryId, w.count]));
  const sum = (k: "gold" | "silver" | "bronze") => r.tally.reduce((n, t) => n + t[k], 0);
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
          <b>Kiểm tra huy chương ở các nội dung có trận xử thắng do bỏ cuộc hoặc rớt cân</b> (nút “Điều chỉnh HC” ở tab Bục trao giải).
          <div className="rs-wo">{r.walkovers.map((w) => `${w.category} · ${w.count} trận xử thắng`).join(" · ")}</div>
        </Alert>
      )}
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { value: "podium", label: "Bục trao giải", count: r.podiums.length },
          { value: "detail", label: "Chi tiết", count: podiums.length + r.unsupported.length },
          { value: "overall", label: "Bảng HCV", count: tally.length },
        ]}
      />
      {tab === "detail" && (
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

      {tab !== "overall" && (tab === "detail" ? noPodiums : r.podiums.length === 0) && (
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

      {tab === "podium" && r.podiums.length > 0 && <ResultsPodiumTab groups={groups} walkovers={woByCat} onAdjust={setMedalFor} />}
      {medalFor && <MedalAdjustDialog categoryId={medalFor} onClose={() => setMedalFor(null)} />}
      {tab === "detail" && !noPodiums && <ResultsDetailTab groups={groups} unsupported={r.unsupported} />}
      {tab === "overall" && <ResultsTallyTab tally={tally} />}
    </>
  );
}
