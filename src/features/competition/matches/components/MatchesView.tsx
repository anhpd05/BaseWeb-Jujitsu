"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, Button, EmptyState, FilterBar, FilterItem, IconButton, Input, LinkButton, PageHeader, Pager, SearchInput, Select, SignatureBand, Tabs, usePagination } from "@/components/ui";
import { Access } from "@/components/layout/Access";
import { useCurrentEvent } from "@/features/competition/events";
import { formatDate } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { MatchDTO } from "@/api/competition/matches";
import { useDays, useMatches } from "../hooks";
import { ExportScoreModal } from "./ExportScoreModal";
import { kgOf } from "./FightRow";
import { MatchDialogs, useMatchDialogs } from "./MatchDialogs";
import { MatchTable } from "./MatchTable";

type Sort = "bout" | "time" | "cat" | "status";
type Tab = "FIGHTING" | "SCHEDULED" | "FINISHED" | "all";
const SORT_LABEL: Record<Sort, string> = { status: "Theo trạng thái", bout: "Theo số trận", time: "Theo giờ", cat: "Theo nội dung" };
const EMPTY = { q: "", cat: "all", day: "all", t1: "", t2: "", sort: "status" as Sort };

const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const SORT_KEY: Record<Sort, (m: MatchDTO) => number> = {
  bout: (m) => m.bout ?? 1e6,
  time: (m) => (m.day ?? 9) * 1e5 + (m.time ? toMin(m.time) : 99999),
  cat: (m) => m.categoryOrder * 100 + m.roundNumber,
  status: (m) => ({ FIGHTING: 0, SCHEDULED: 1, FINISHED: 2, BYE: 3 })[m.status] * 1e6 + (m.day ?? 9) * 1e5 + (m.time ? toMin(m.time) : 99999),
};

/** OPS-06 · Trận đấu: live fight cards on top, then every match as an MMA-style table (STT, red over blue). */
export function MatchesView() {
  const router = useRouter();
  const { eventId } = useCurrentEvent();
  const { data: all = [] } = useMatches(eventId, { publishedOnly: true });
  const { data: days = [] } = useDays(eventId);
  const dialogs = useMatchDialogs();
  const [exporting, setExporting] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [tab, setTab] = useState<Tab>("all");
  const [f, setF] = useState(EMPTY);
  const set = <K extends keyof typeof f>(k: K) => (v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));

  const real = all.filter((m) => !m.bye);
  const q = f.q.trim().toLowerCase();
  const badRange = !!f.t1 && !!f.t2 && f.t1 > f.t2;
  const filtered = real
    .filter(
      (m) =>
        (!q || `${m.red.known ? m.red.name : ""} ${m.blue.known ? m.blue.name : ""} ${m.bout ?? ""}`.toLowerCase().includes(q)) &&
        (f.cat === "all" || m.categoryId === f.cat) &&
        (f.day === "all" || (f.day === "none" ? !m.day : String(m.day) === f.day)) &&
        // Khoảng giờ ngược (từ > đến) thì bỏ lọc giờ và báo lỗi, thay vì trả danh sách rỗng không rõ lý do.
        (badRange || !f.t1 || (m.time && m.time >= f.t1)) &&
        (badRange || !f.t2 || (m.time && m.time <= f.t2)),
    )
    .sort((a, b) => SORT_KEY[f.sort](a) - SORT_KEY[f.sort](b));
  const rows = tab === "all" ? filtered : filtered.filter((m) => m.status === tab);
  const page = usePagination(rows, 12, JSON.stringify([f, tab]));
  const count = (t: Tab) => (t === "all" ? filtered.length : filtered.filter((m) => m.status === t).length);
  const live = filtered.filter((m) => m.status === "FIGHTING");
  const categories = [...new Map(all.map((m) => [m.categoryId, [m.categoryName, m.categoryOrder] as const])).entries()].sort((a, b) => a[1][1] - b[1][1]);

  // Active filters shown as removable chips; the search box and the status tabs have their own controls.
  const chips: { key: "cat" | "day" | "t1" | "t2" | "sort"; label: string }[] = [];
  if (f.cat !== "all") chips.push({ key: "cat", label: `Nội dung: ${categories.find(([id]) => id === f.cat)?.[1][0] ?? f.cat}` });
  if (f.day !== "all") {
    const d = days.find((x) => String(x.day) === f.day);
    chips.push({ key: "day", label: f.day === "none" ? "Chưa xếp ngày" : d ? `Ngày ${d.day} · ${formatDate(d.date)}` : `Ngày ${f.day}` });
  }
  if (f.t1) chips.push({ key: "t1", label: `Từ ${f.t1}` });
  if (f.t2) chips.push({ key: "t2", label: `Đến ${f.t2}` });
  if (f.sort !== "status") chips.push({ key: "sort", label: SORT_LABEL[f.sort] });
  const filtering = chips.length > 0 || !!q;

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
          ["Đang đấu", real.filter((m) => m.status === "FIGHTING").length, "red"],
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
        <div className="mt-bar">
          <div className="mt-search">
            <SearchInput value={f.q} onChange={(e) => set("q")(e.target.value)} placeholder="Tên võ sĩ, số trận" aria-label="Tìm trận theo tên võ sĩ hoặc số trận" />
          </div>
          <Button variant="ghost" icon={showFilters ? "chevU" : "chevD"} aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
            {chips.length > 0 ? `Bộ lọc · ${chips.length}` : "Bộ lọc"}
          </Button>
        </div>
      </div>
      {filtering && (
        <div className="mt-chips">
          <span className="mt-chips-t">Đang lọc:</span>
          {q && (
            <button type="button" className="mt-chip" aria-label={`Bỏ từ khóa ${f.q.trim()}`} onClick={() => set("q")("")}>
              Từ khóa “{f.q.trim()}” <span aria-hidden>×</span>
            </button>
          )}
          {chips.map((c) => (
            <button key={c.key} type="button" className="mt-chip" aria-label={`Bỏ lọc ${c.label}`} onClick={() => setF((x) => ({ ...x, [c.key]: EMPTY[c.key] }))}>
              {c.label} <span aria-hidden>×</span>
            </button>
          ))}
          <LinkButton onClick={() => setF(EMPTY)}>Xóa bộ lọc</LinkButton>
        </div>
      )}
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
            <Input type="time" aria-label="Từ giờ" max={f.t2 || undefined} value={f.t1} onChange={(e) => set("t1")(e.target.value)} />
          </FilterItem>
          <FilterItem label="Đến giờ">
            <Input type="time" aria-label="Đến giờ" min={f.t1 || undefined} value={f.t2} onChange={(e) => set("t2")(e.target.value)} />
          </FilterItem>
          <FilterItem label="Sắp xếp">
            <Select
              value={f.sort}
              onChange={(e) => set("sort")(e.target.value as Sort)}
              options={(Object.keys(SORT_LABEL) as Sort[]).map((value) => ({ value, label: SORT_LABEL[value] }))}
            />
          </FilterItem>
          <FilterItem width="auto">
            <Button variant="ghost" icon="refresh" onClick={() => setF(EMPTY)}>
              Đặt lại
            </Button>
          </FilterItem>
        </FilterBar>
      )}
      {badRange && (
        <Alert tone="err">
          Giờ “Từ” ({f.t1}) đang sau giờ “Đến” ({f.t2}) nên chưa lọc theo giờ. Sửa lại khoảng giờ.
        </Alert>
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
                  <small>Ngày</small>
                  {m.day && m.date ? `${m.day} · ${formatDate(m.date)}` : "—"}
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
          <b className="h2">Danh sách trận</b>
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
        {all.length > 0 && rows.length === 0 && (
          <EmptyState title="Không có trận">
            {filtering && filtered.length === 0
              ? q
                ? `Không có trận nào khớp “${f.q.trim()}”${chips.length > 0 ? " với các bộ lọc đang bật" : ""}.`
                : "Không có trận nào khớp các bộ lọc đang bật."
              : "Không có trận nào ở mục này."}
            {filtering && filtered.length === 0 ? <Button onClick={() => setF(EMPTY)}>Xóa bộ lọc</Button> : tab !== "all" && <Button onClick={() => setTab("all")}>Xem tất cả trận</Button>}
          </EmptyState>
        )}
        {page.rows.length > 0 && (
          <MatchTable
            rows={page.rows}
            start={page.page * page.size + 1}
            onOpen={(m) => dialogs.open("detail", m)}
            actions={(m) => (
              <>
                <IconButton icon="eye" label="Xem chi tiết" onClick={() => dialogs.open("detail", m)} />
                <Access perm={PERMS.MATCHES_RECORD_RESULT} hide>
                  <IconButton icon="edit" label="Sửa kết quả" onClick={() => dialogs.open("edit", m)} />
                </Access>
                <Access perm={PERMS.MATCH_SCORES_VIEW} hide>
                  <IconButton icon="file" label="Truy xuất điểm" onClick={() => dialogs.open("score", m)} />
                </Access>
              </>
            )}
          />
        )}
        {rows.length > 0 && (
          <div className="card-f">
            <span>Bấm vào trận hoặc nút mắt để xem chi tiết · bút: sửa kết quả · tệp: truy xuất điểm</span>
            <Pager p={page} />
          </div>
        )}
      </section>
      <MatchDialogs eventId={eventId} state={dialogs} />
      {exporting && <ExportScoreModal eventId={eventId} onClose={() => setExporting(false)} />}
    </>
  );
}
