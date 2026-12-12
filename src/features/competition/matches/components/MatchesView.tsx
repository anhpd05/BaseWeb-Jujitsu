"use client";

import { useEffect, useRef, useState } from "react";
import { Alert, Button, Card, CardFooter, CardHeader, EmptyState, ErrorState, FilterBar, FilterItem, Icon, IconButton, Input, LinkButton, LoadingState, PageHeader, Pager, SearchInput, Select, SignatureBand, Tabs, usePagination } from "@/components/ui";
import { Access } from "@/components/layout/Access";
import { EventBoundary, useCurrentEvent } from "@/features/competition/events";
import { formatDate } from "@/lib/format";
import { PERMS } from "@/lib/permissions";
import type { MatchDTO } from "@/api/competition/matches";
import { useDays, useMatches } from "../hooks";
import { MATCH_STATUS } from "../model";
import { ExportScoreModal } from "./ExportScoreModal";
import { kgOf } from "./FightRow";
import { MatchDialogs, useMatchDialogs } from "./MatchDialogs";
import { MatchTable, matchRowId } from "./MatchTable";

type Sort = "bout" | "time" | "cat" | "status";
type Tab = "FIGHTING" | "SCHEDULED" | "FINISHED" | "all";
const SORT_LABEL: Record<Sort, string> = { bout: "Theo số trận", status: "Theo trạng thái", time: "Theo giờ", cat: "Theo nội dung" };
// Mặc định xếp theo số trận tăng dần (trận đã kết thúc vẫn nằm đúng chỗ); trận chưa có số xuống cuối.
const EMPTY = { q: "", cat: "all", day: "all", t1: "", t2: "", sort: "bout" as Sort };

const toMin = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const SORT_KEY: Record<Sort, (m: MatchDTO) => number> = {
  bout: (m) => m.bout ?? 1e6,
  time: (m) => (m.day ?? 9) * 1e5 + (m.time ? toMin(m.time) : 99999),
  cat: (m) => m.categoryOrder * 100 + m.roundNumber,
  status: (m) => ({ FIGHTING: 0, SCHEDULED: 1, FINISHED: 2, BYE: 3 })[m.status] * 1e6 + (m.day ?? 9) * 1e5 + (m.time ? toMin(m.time) : 99999),
};

/** Trận đấu: tab trạng thái và bộ lọc, thẻ trận đang đấu, bảng trận (góc đỏ trên góc xanh) và các hộp tra cứu/sửa. */
export function MatchesView() {
  const ev = useCurrentEvent();
  const { eventId } = ev;
  const matchesQ = useMatches(eventId, { publishedOnly: true });
  const all = matchesQ.data ?? [];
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
  const count = (t: Tab) => (t === "all" ? real.length : real.filter((m) => m.status === t).length);
  const shownCount = (t: Tab) => (t === "all" ? filtered.length : filtered.filter((m) => m.status === t).length);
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
  if (f.sort !== EMPTY.sort) chips.push({ key: "sort", label: SORT_LABEL[f.sort] });
  const filtering = chips.length > 0 || !!q;
  const ready = !!ev.event && !ev.isError && !matchesQ.isError && !!matchesQ.data;

  // Mở màn: nhảy tới trang có trận đang đấu và cuộn tới dòng đó, chỉ một lần khi danh sách tải xong (lần làm mới sau
  // không kéo người dùng khỏi chỗ đang xem).
  const opened = useRef(false);
  const [focusId, setFocusId] = useState<string | null>(null);
  const liveIdx = ready ? rows.findIndex((m) => m.status === "FIGHTING") : -1;
  useEffect(() => {
    if (!ready || opened.current) return;
    opened.current = true;
    if (liveIdx < 0) return;
    page.go(Math.floor(liveIdx / page.size));
    setFocusId(rows[liveIdx].id);
  }, [ready, liveIdx, page, rows]);
  useEffect(() => {
    if (!focusId) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(matchRowId(focusId))?.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    setFocusId(null);
  }, [focusId]);

  const header = (
      <PageHeader
        eyebrow={ev.event ? `Vận hành thi đấu · ${ev.event.name}` : "Vận hành thi đấu"}
        title="Trận đấu"
        subtitle="Tất cả trận của nội dung đã công khai sơ đồ. Bấm một trận để xem chi tiết, sửa kết quả hoặc truy xuất điểm."
        actions={ready && (
          <>
            <Access perm={PERMS.SCHEDULES_DAYS} hide>
              <Button variant="ghost" icon="download" onClick={() => setExporting(true)}>
                Xuất lịch sử điểm
              </Button>
            </Access>
            <Button icon="monitor" href={`/lich-thi-dau?eventId=${eventId}`}>
              Mở màn khán giả
            </Button>
          </>
        )}
      />
  );

  if (!ready) {
    return (
      <>
        {header}
        <EventBoundary ev={ev}>
          {matchesQ.isError ? (
            <ErrorState what="danh sách trận" onRetry={() => matchesQ.refetch()} />
          ) : (
            <Card>
              <LoadingState label="Đang tải danh sách trận…" />
            </Card>
          )}
        </EventBoundary>
      </>
    );
  }

  return (
    <>
      {header}
      <SignatureBand
        kind="stats"
        stats={[
          [MATCH_STATUS.FIGHTING.label, count("FIGHTING"), "red"],
          [MATCH_STATUS.FINISHED.label, count("FINISHED"), "green"],
          [MATCH_STATUS.SCHEDULED.label, count("SCHEDULED"), "ink"],
          ["Chưa có số trận", real.filter((m) => !m.bout).length, "gold"],
        ]}
      />
      <Tabs<Tab>
        value={tab}
        onChange={setTab}
        items={[
          { value: "FIGHTING", label: MATCH_STATUS.FIGHTING.label, count: shownCount("FIGHTING") },
          { value: "SCHEDULED", label: MATCH_STATUS.SCHEDULED.label, count: shownCount("SCHEDULED") },
          { value: "FINISHED", label: MATCH_STATUS.FINISHED.label, count: shownCount("FINISHED") },
          { value: "all", label: "Tất cả", count: shownCount("all") },
        ]}
      />
      <FilterBar>
        <FilterItem label="Tìm trận" width="lg">
          <SearchInput value={f.q} onChange={(e) => set("q")(e.target.value)} placeholder="Tên võ sĩ, số trận" aria-label="Tìm trận theo tên võ sĩ hoặc số trận" />
        </FilterItem>
        <FilterItem width="auto">
          <Button variant="ghost" icon={showFilters ? "chevU" : "chevD"} aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
            {chips.length > 0 ? `Bộ lọc · ${chips.length}` : "Bộ lọc"}
          </Button>
        </FilterItem>
      </FilterBar>
      {filtering && (
        <div className="mt-chips">
          <span className="mt-chips-t">Đang lọc:</span>
          {q && (
            <button type="button" className="mt-chip" aria-label={`Bỏ từ khóa ${f.q.trim()}`} onClick={() => set("q")("")}>
              Từ khóa “{f.q.trim()}” <Icon name="x" />
            </button>
          )}
          {chips.map((c) => (
            <button key={c.key} type="button" className="mt-chip" aria-label={`Bỏ lọc ${c.label}`} onClick={() => setF((x) => ({ ...x, [c.key]: EMPTY[c.key] }))}>
              {c.label} <Icon name="x" />
            </button>
          ))}
          <LinkButton onClick={() => setF(EMPTY)}>Xóa bộ lọc</LinkButton>
        </div>
      )}
      {showFilters && (
        <FilterBar>
          <FilterItem label="Nội dung" width="lg">
            <Select value={f.cat} onChange={(e) => set("cat")(e.target.value)} aria-label="Nội dung" options={[{ value: "all", label: "Mọi nội dung" }, ...categories.map(([value, [label]]) => ({ value, label }))]} />
          </FilterItem>
          <FilterItem label="Ngày thi đấu">
            <Select
              value={f.day}
              aria-label="Ngày thi đấu"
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
              aria-label="Sắp xếp"
              onChange={(e) => set("sort")(e.target.value as Sort)}
              options={(Object.keys(SORT_LABEL) as Sort[]).map((value) => ({ value, label: SORT_LABEL[value] }))}
            />
          </FilterItem>
          <FilterItem width="auto">
            <Button variant="ghost" icon="refresh" onClick={() => setF(EMPTY)}>
              Xóa bộ lọc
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
              <span className="lb-h">
                <span>
                  {m.bout ? `#${m.bout}` : "—"} · {m.slotName ?? "—"} · {m.roundLabel} · {kgOf(m.categoryName)}
                </span>
                <span>{m.time ?? ""}</span>
              </span>
              <span className="lb-v">
                <b className="lb-r" title={m.red.name}>
                  {m.red.name}
                </b>
                <i>
                  {m.scoreRed}:{m.scoreBlue}
                </i>
                <b className="lb-b" title={m.blue.name}>
                  {m.blue.name}
                </b>
              </span>
            </button>
          ))}
        </div>
      )}

      <Card>
        <CardHeader title="Danh sách trận" count={`${rows.length} trận`} />
        {real.length === 0 && (
          <EmptyState title="Chưa có trận công khai">
            Công khai sơ đồ của ít nhất một nội dung để trận xuất hiện ở đây.
            <Button variant="primary" href="/btc/draw">
              Đi tới Sơ đồ thi đấu
            </Button>
          </EmptyState>
        )}
        {real.length > 0 && rows.length === 0 && (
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
        {page.pages > 1 && (
          <CardFooter className="mt-footer">
            <Pager p={page} />
          </CardFooter>
        )}
      </Card>
      <MatchDialogs eventId={eventId} state={dialogs} />
      {exporting && <ExportScoreModal eventId={eventId} onClose={() => setExporting(false)} />}
    </>
  );
}
