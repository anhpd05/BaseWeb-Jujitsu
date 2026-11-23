"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, EmptyState, FilterBar, FilterItem, IconButton, Input, PageHeader, Pager, SearchInput, Select, SignatureBand, Tabs, usePagination } from "@/components/ui";
import { useCurrentEvent } from "@/features/competition/events";
import { formatDate } from "@/lib/format";
import type { MatchDTO } from "@/api/competition/matches";
import { useDays, useMatches } from "../hooks";
import { ExportScoreModal } from "./ExportScoreModal";
import { FightRow, kgOf } from "./FightRow";
import { MatchDialogs, useMatchDialogs } from "./MatchDialogs";

type Sort = "bout" | "time" | "cat" | "status";
type Tab = "FIGHTING" | "SCHEDULED" | "FINISHED" | "all";
const EMPTY = { q: "", cat: "all", day: "all", t1: "", t2: "", sort: "status" as Sort };

const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const SORT_KEY: Record<Sort, (m: MatchDTO) => number> = {
  bout: (m) => m.bout ?? 1e6,
  time: (m) => (m.day ?? 9) * 1e5 + (m.time ? toMin(m.time) : 99999),
  cat: (m) => m.categoryOrder * 100 + m.roundNumber,
  status: (m) => ({ FIGHTING: 0, SCHEDULED: 1, FINISHED: 2, BYE: 3 })[m.status] * 1e6 + (m.day ?? 9) * 1e5 + (m.time ? toMin(m.time) : 99999),
};

/** OPS-06 · Trận đấu — VIMMA layout: live fight cards on top, the full fight card list below. */
export function MatchesView() {
  const router = useRouter();
  const { eventId } = useCurrentEvent();
  const { data: all = [] } = useMatches(eventId, { publishedOnly: true });
  const { data: days = [] } = useDays();
  const dialogs = useMatchDialogs();
  const [exporting, setExporting] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [tab, setTab] = useState<Tab>("all");
  const [f, setF] = useState(EMPTY);
  const set = <K extends keyof typeof f>(k: K) => (v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const real = all.filter((m) => !m.bye);
  const q = f.q.trim().toLowerCase();
  const filtered = real
    .filter(
      (m) =>
        (!q || `${m.red.known ? m.red.name : ""} ${m.blue.known ? m.blue.name : ""} ${m.bout ?? ""}`.toLowerCase().includes(q)) &&
        (f.cat === "all" || m.categoryId === f.cat) &&
        (f.day === "all" || (f.day === "none" ? !m.day : String(m.day) === f.day)) &&
        (!f.t1 || (m.time && m.time >= f.t1)) &&
        (!f.t2 || (m.time && m.time <= f.t2)),
    )
    .sort((a, b) => SORT_KEY[f.sort](a) - SORT_KEY[f.sort](b));
  const rows = tab === "all" ? filtered : filtered.filter((m) => m.status === tab);
  const page = usePagination(rows, 12, JSON.stringify([f, tab]));
  const count = (t: Tab) => (t === "all" ? filtered.length : filtered.filter((m) => m.status === t).length);
  const live = real.filter((m) => m.status === "FIGHTING");
  const categories = [...new Map(all.map((m) => [m.categoryId, [m.categoryName, m.categoryOrder] as const])).entries()].sort((a, b) => a[1][1] - b[1][1]);

  return (
    <>
      <PageHeader
        eyebrow="Sắp xếp thi đấu"
        title="Trận đấu"
        subtitle="Tất cả trận của nội dung đã công khai sơ đồ. Bấm một trận để xem chi tiết, sửa kết quả hoặc truy xuất điểm."
        actions={
          <>
            <Button variant="ghost" icon="download" onClick={() => setExporting(true)}>
              Xuất lịch sử điểm
            </Button>
            <Button icon="monitor" href={`/lich-thi-dau?eventId=${eventId}`}>
              Màn khán giả
            </Button>
          </>
        }
      />
      <SignatureBand
        kind="stats"
        stats={[
          ["Đang đấu", live.length, "red"],
          ["Đã xong", real.filter((m) => m.status === "FINISHED").length, "green"],
          ["Sắp tới", real.filter((m) => m.status === "SCHEDULED").length, "ink"],
          ["Chưa có số trận", real.filter((m) => !m.bout).length, "gold"],
        ]}
      />
      <div className="toolbar">
        <Tabs<Tab>
          value={tab}
          onChange={setTab}
          items={[
            { value: "FIGHTING", label: "Đang đấu", count: count("FIGHTING") },
            { value: "SCHEDULED", label: "Sắp tới", count: count("SCHEDULED") },
            { value: "FINISHED", label: "Đã xong", count: count("FINISHED") },
            { value: "all", label: "Tất cả", count: count("all") },
          ]}
        />
        <div className="row" style={{ gap: 8 }}>
          <div style={{ width: 280 }}>
            <SearchInput value={f.q} onChange={(e) => set("q")(e.target.value)} placeholder="Tên võ sĩ, số trận" />
          </div>
          <Button variant="ghost" icon={showFilters ? "chevU" : "chevD"} onClick={() => setShowFilters((v) => !v)}>
            Bộ lọc
          </Button>
        </div>
      </div>
      {showFilters && (
        <FilterBar>
          <FilterItem label="Nội dung" width="lg">
            <Select value={f.cat} onChange={(e) => set("cat")(e.target.value)} options={[{ value: "all", label: "Mọi nội dung" }, ...categories.map(([value, [label]]) => ({ value, label }))]} />
          </FilterItem>
          <FilterItem label="Ngày thi đấu">
            <Select
              value={f.day}
              onChange={(e) => set("day")(e.target.value)}
              options={[{ value: "all", label: "Mọi ngày" }, ...days.map((d) => ({ value: String(d.day), label: `Ngày ${d.day} · ${formatDate(d.date)}` })), { value: "none", label: "Chưa xếp ngày" }]}
            />
          </FilterItem>
          <FilterItem label="Từ giờ">
            <Input type="time" value={f.t1} onChange={(e) => set("t1")(e.target.value)} />
          </FilterItem>
          <FilterItem label="Đến giờ">
            <Input type="time" value={f.t2} onChange={(e) => set("t2")(e.target.value)} />
          </FilterItem>
          <FilterItem label="Sắp xếp">
            <Select
              value={f.sort}
              onChange={(e) => set("sort")(e.target.value as Sort)}
              options={[
                { value: "status", label: "Theo trạng thái" },
                { value: "bout", label: "Theo số trận" },
                { value: "time", label: "Theo giờ" },
                { value: "cat", label: "Theo nội dung" },
              ]}
            />
          </FilterItem>
          <FilterItem width="auto">
            <Button variant="ghost" icon="refresh" onClick={() => setF(EMPTY)}>
              Đặt lại
            </Button>
          </FilterItem>
        </FilterBar>
      )}

      {live.length > 0 && (tab === "all" || tab === "FIGHTING") && (
        <div className="livegrid">
          {live.map((m) => (
            <button key={m.id} type="button" className="livebox" onClick={() => dialogs.open("detail", m)}>
              <div className="lb-h">
                <span>
                  {m.slotName ?? "—"} · {m.roundLabel} · {kgOf(m.categoryName)}
                </span>
                <span>{m.time ?? ""}</span>
              </div>
              {(["red", "blue"] as const).map((c) => (
                <div key={c} className={`lb-c ${c}`}>
                  <span>
                    <b>{m[c].name}</b>
                    <small>{m[c].unitShort}</small>
                  </span>
                  <i>{c === "red" ? m.scoreRed : m.scoreBlue}</i>
                </div>
              ))}
              <div className="lb-f">
                <span>
                  <small>Trận</small>
                  {m.bout ? `#${m.bout}` : "—"}
                </span>
                <span>
                  <small>Điểm</small>
                  {m.scoreRed}·{m.scoreBlue}
                </span>
                <span>
                  <small>Nội dung</small>
                  {m.categoryAgeGroup || "—"}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      <section className="panel">
        <div className="panel-h">
          <b className="h2">Thẻ đấu đầy đủ</b>
          <span className="badge">{rows.length} trận</span>
        </div>
        {all.length === 0 && (
          <EmptyState title="Chưa có trận công khai">
            Công khai sơ đồ của ít nhất một nội dung để trận xuất hiện ở đây.
            <Button variant="primary" onClick={() => router.push("/btc/draw")}>
              Đi tới Sơ đồ thi đấu
            </Button>
          </EmptyState>
        )}
        {all.length > 0 && rows.length === 0 && <EmptyState title="Không có trận">Không có trận trong mục này hoặc không khớp bộ lọc.</EmptyState>}
        {page.rows.map((m) => (
          <FightRow
            key={m.id}
            m={m}
            onClick={() => dialogs.open("detail", m)}
            extra={
              <>
                <IconButton icon="edit" label="Sửa kết quả" onClick={() => dialogs.open("edit", m)} />
                <IconButton icon="file" label="Truy xuất điểm" onClick={() => dialogs.open("score", m)} />
              </>
            }
          />
        ))}
        {rows.length > 0 && (
          <div className="card-f">
            <span>Bấm vào trận để xem chi tiết · bút: sửa kết quả · tệp: truy xuất điểm</span>
            <Pager p={page} />
          </div>
        )}
      </section>
      <MatchDialogs eventId={eventId} state={dialogs} />
      {exporting && <ExportScoreModal eventId={eventId} onClose={() => setExporting(false)} />}
    </>
  );
}
